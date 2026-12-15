const Hotel = require('../models/Hotel');
const Destination = require('../models/Destination');
const {
  escapeRegex,
  isValidObjectId,
  isNonEmptyString,
  normalizeStringArray,
  parsePagination,
  parseOptionalNumber,
} = require('../utils/validators');

/**
 * Builds Mongo filter and pagination options for hotel listing/search.
 */
async function buildHotelQuery(query) {
  const { destinationId, minPrice, maxPrice, minStars, starRating, q, checkIn, checkOut, guests, sortBy, sortOrder } = query;

  const pagination = parsePagination(query, 20, 100);
  if (pagination.error) {
    return { error: pagination.error, fields: [pagination.field] };
  }

  const minPriceParsed = parseOptionalNumber(minPrice, 'minPrice');
  if (minPriceParsed.error) return { error: minPriceParsed.error, fields: [minPriceParsed.field] };

  const maxPriceParsed = parseOptionalNumber(maxPrice, 'maxPrice');
  if (maxPriceParsed.error) return { error: maxPriceParsed.error, fields: [maxPriceParsed.field] };

  if (minPriceParsed.provided && maxPriceParsed.provided && minPriceParsed.value > maxPriceParsed.value) {
    return { error: 'minPrice cannot exceed maxPrice', fields: ['minPrice', 'maxPrice'] };
  }

  const filter = { isActive: true };

  if (destinationId !== undefined && destinationId !== '') {
    if (!isValidObjectId(destinationId)) {
      return { error: 'Invalid destinationId format', fields: ['destinationId'] };
    }
    filter.destinationId = destinationId;
  }

  if (minStars !== undefined && minStars !== '') {
    const stars = Number(minStars);
    if (!Number.isFinite(stars) || stars < 1 || stars > 5) {
      return { error: 'minStars must be a number between 1 and 5', fields: ['minStars'] };
    }
    filter.starRating = { ...filter.starRating, $gte: stars };
  }

  if (starRating !== undefined && starRating !== '') {
    const exactStars = Number(starRating);
    if (!Number.isFinite(exactStars) || exactStars < 1 || exactStars > 5) {
      return { error: 'starRating must be a number between 1 and 5', fields: ['starRating'] };
    }
    filter.starRating = exactStars;
  }

  if (minPriceParsed.provided || maxPriceParsed.provided) {
    filter.pricePerNight = {};
    if (minPriceParsed.provided) filter.pricePerNight.$gte = minPriceParsed.value;
    if (maxPriceParsed.provided) filter.pricePerNight.$lte = maxPriceParsed.value;
  }

  if (checkIn || checkOut) {
    const inDate = checkIn ? new Date(checkIn) : null;
    const outDate = checkOut ? new Date(checkOut) : null;
    if (inDate && Number.isNaN(inDate.getTime())) {
      return { error: 'Invalid checkIn date', fields: ['checkIn'] };
    }
    if (outDate && Number.isNaN(outDate.getTime())) {
      return { error: 'Invalid checkOut date', fields: ['checkOut'] };
    }
    if (inDate && outDate && outDate <= inDate) {
      return { error: 'checkOut date must be after checkIn date', fields: ['checkOut'] };
    }
  }

  if (guests !== undefined && guests !== '') {
    const guestsNum = Number(guests);
    if (!Number.isInteger(guestsNum) || guestsNum < 1) {
      return { error: 'guests must be a positive integer', fields: ['guests'] };
    }
  }

  if (isNonEmptyString(q)) {
    const pattern = escapeRegex(q.trim());
    const matchingDestinations = await Destination.find({
      isActive: true,
      $or: [
        { name: { $regex: pattern, $options: 'i' } },
        { country: { $regex: pattern, $options: 'i' } },
      ],
    }).select('_id');

    const destIds = matchingDestinations.map((d) => d._id);
    filter.$or = [
      { name: { $regex: pattern, $options: 'i' } },
      { location: { $regex: pattern, $options: 'i' } },
      { address: { $regex: pattern, $options: 'i' } },
      ...(destIds.length > 0 ? [{ destinationId: { $in: destIds } }] : []),
    ];
  }

  let sort = { createdAt: -1 };
  const dir = sortOrder === 'asc' ? 1 : -1;
  if (sortBy === 'price') {
    sort = { pricePerNight: sortOrder === 'desc' ? -1 : 1 };
  } else if (sortBy === 'rating') {
    sort = { starRating: dir, pricePerNight: 1 };
  }

  return { filter, pagination, sort };
}

/**
 * Validates hotel create/update payload.
 */
function validateHotelPayload(body, { isUpdate = false } = {}) {
  const {
    name,
    destinationId,
    images,
    starRating,
    pricePerNight,
    facilities,
    description,
    address,
    location,
    availableRooms,
    contactDetails,
    isAvailable,
    isActive,
  } = body;
  const errors = [];
  const fields = [];
  const data = {};

  if (!isUpdate || name !== undefined) {
    if (!isNonEmptyString(name)) {
      errors.push('Hotel name is required');
      fields.push('name');
    } else {
      data.name = name.trim();
    }
  }

  if (!isUpdate || destinationId !== undefined) {
    if (!destinationId || !isValidObjectId(destinationId)) {
      errors.push('Valid destinationId is required');
      fields.push('destinationId');
    } else {
      data.destinationId = destinationId;
    }
  }

  if (!isUpdate || pricePerNight !== undefined) {
    const priceNum = pricePerNight === '' || pricePerNight === null || pricePerNight === undefined
      ? NaN
      : Number(pricePerNight);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      errors.push('pricePerNight must be a non-negative number');
      fields.push('pricePerNight');
    } else {
      data.pricePerNight = priceNum;
    }
  }

  if (starRating !== undefined && starRating !== '') {
    const starsNum = Number(starRating);
    if (!Number.isFinite(starsNum) || starsNum < 1 || starsNum > 5) {
      errors.push('starRating must be between 1 and 5');
      fields.push('starRating');
    } else {
      data.starRating = starsNum;
    }
  }

  for (const [key, val] of Object.entries({ images, facilities })) {
    const normalized = normalizeStringArray(val);
    if (!normalized.valid) {
      errors.push(`${key} must be an array of strings`);
      fields.push(key);
    } else if (normalized.value !== undefined) {
      data[key] = normalized.value;
    }
  }

  if (description !== undefined) {
    data.description = typeof description === 'string' ? description.trim() : '';
  }

  if (address !== undefined) {
    data.address = typeof address === 'string' ? address.trim() : '';
  }

  if (location !== undefined) {
    data.location = typeof location === 'string' ? location.trim() : '';
  }

  if (availableRooms !== undefined && availableRooms !== '') {
    const roomsNum = Number(availableRooms);
    if (!Number.isInteger(roomsNum) || roomsNum < 0) {
      errors.push('availableRooms must be a non-negative integer');
      fields.push('availableRooms');
    } else {
      data.availableRooms = roomsNum;
    }
  }

  if (contactDetails !== undefined && contactDetails !== null && typeof contactDetails === 'object') {
    data.contactDetails = {
      phone: typeof contactDetails.phone === 'string' ? contactDetails.phone.trim() : '',
      email: typeof contactDetails.email === 'string' ? contactDetails.email.trim() : '',
    };
  }

  if (isAvailable !== undefined) {
    if (typeof isAvailable !== 'boolean') {
      errors.push('isAvailable must be a boolean');
      fields.push('isAvailable');
    } else {
      data.isAvailable = isAvailable;
    }
  }

  if (isUpdate && isActive !== undefined) {
    if (typeof isActive !== 'boolean') {
      errors.push('isActive must be a boolean');
      fields.push('isActive');
    } else {
      data.isActive = isActive;
    }
  }

  return { errors, fields, data };
}

/**
 * Shared handler for GET /api/hotels and GET /api/hotels/search
 * Query params: destinationId, minPrice, maxPrice, minStars, starRating, q, checkIn, checkOut, guests, page, limit
 * Requirements: 6.1–6.6
 */
async function listHotels(req, res, next) {
  try {
    const built = await buildHotelQuery(req.query);
    if (built.error) {
      return res.status(400).json({
        success: false,
        message: built.error,
        fields: built.fields,
      });
    }

    const { filter, pagination, sort } = built;
    const { page, limit, skip } = pagination;

    const [hotels, total] = await Promise.all([
      Hotel.find(filter)
        .populate('destinationId', 'name country')
        .sort(sort || { createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Hotel.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: hotels,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/hotels
 */
const getAll = listHotels;

/**
 * GET /api/hotels/search
 */
const search = listHotels;

/**
 * GET /api/hotels/:id
 */
async function getById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid hotel ID format', fields: ['id'] });
    }
    const hotel = await Hotel.findById(req.params.id).populate('destinationId', 'name country');
    if (!hotel) return res.status(404).json({ success: false, message: 'Hotel not found' });
    return res.status(200).json({ success: true, data: hotel });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/hotels/destination/:destinationId
 */
async function getByDestination(req, res, next) {
  try {
    if (!isValidObjectId(req.params.destinationId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid destinationId format',
        fields: ['destinationId'],
      });
    }

    const pagination = parsePagination(req.query, 20, 100);
    if (pagination.error) {
      return res.status(400).json({
        success: false,
        message: pagination.error,
        fields: [pagination.field],
      });
    }

    const filter = { destinationId: req.params.destinationId, isActive: true };
    const { page, limit, skip } = pagination;

    const [hotels, total] = await Promise.all([
      Hotel.find(filter)
        .populate('destinationId', 'name country')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Hotel.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: hotels,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/hotels  (Admin only)
 * Requirement: 14.4
 */
async function create(req, res, next) {
  try {
    const { errors, fields, data } = validateHotelPayload(req.body, { isUpdate: false });
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.join(', '),
        fields,
      });
    }

    const destExists = await Destination.findById(data.destinationId).select('_id');
    if (!destExists) {
      return res.status(404).json({
        success: false,
        message: 'Referenced destination not found',
        fields: ['destinationId'],
      });
    }

    const created = await Hotel.create(data);
    const hotel = await Hotel.findById(created._id).populate('destinationId', 'name country');
    return res.status(201).json({ success: true, data: hotel });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/hotels/:id  (Admin only)
 */
async function update(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid hotel ID format', fields: ['id'] });
    }

    const { errors, fields, data } = validateHotelPayload(req.body, { isUpdate: true });
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.join(', '),
        fields,
      });
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'At least one valid field must be provided for update',
      });
    }

    if (data.destinationId) {
      const destExists = await Destination.findById(data.destinationId).select('_id');
      if (!destExists) {
        return res.status(404).json({
          success: false,
          message: 'Referenced destination not found',
          fields: ['destinationId'],
        });
      }
    }

    const hotel = await Hotel.findByIdAndUpdate(
      req.params.id,
      data,
      { new: true, runValidators: true }
    ).populate('destinationId', 'name country');

    if (!hotel) return res.status(404).json({ success: false, message: 'Hotel not found' });
    return res.status(200).json({ success: true, data: hotel });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/hotels/:id  (Admin only)
 */
async function remove(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid hotel ID format', fields: ['id'] });
    }

    const hotel = await Hotel.findByIdAndDelete(req.params.id);
    if (!hotel) return res.status(404).json({ success: false, message: 'Hotel not found' });
    return res.status(200).json({ success: true, message: 'Hotel deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, search, getById, getByDestination, create, update, remove };
