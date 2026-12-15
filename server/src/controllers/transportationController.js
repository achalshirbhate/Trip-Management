const Transportation = require('../models/Transportation');
const {
  escapeRegex,
  isValidObjectId,
  isNonEmptyString,
  parsePagination,
  parseOptionalNumber,
} = require('../utils/validators');

const VALID_TYPES = ['flight', 'train', 'bus', 'cab', 'rental_car'];

/**
 * Builds Mongo filter and pagination/sort options for transportation listing/search.
 * Requirements: 5.1–5.6
 */
function buildTransportationQuery(query) {
  const { type, origin, destination, departureDate, minPrice, maxPrice, sortBy, sortOrder, q } = query;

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

  if (type !== undefined && type !== '') {
    if (!VALID_TYPES.includes(type)) {
      return { error: `type must be one of: ${VALID_TYPES.join(', ')}`, fields: ['type'] };
    }
    filter.type = type;
  }

  if (isNonEmptyString(origin)) {
    filter.origin = { $regex: escapeRegex(origin.trim()), $options: 'i' };
  }

  if (isNonEmptyString(destination)) {
    filter.destination = { $regex: escapeRegex(destination.trim()), $options: 'i' };
  }

  if (isNonEmptyString(q)) {
    const pattern = escapeRegex(q.trim());
    filter.$or = [
      { carrierName: { $regex: pattern, $options: 'i' } },
      { origin: { $regex: pattern, $options: 'i' } },
      { destination: { $regex: pattern, $options: 'i' } },
      { vehicleClass: { $regex: pattern, $options: 'i' } },
    ];
  }

  if (departureDate !== undefined && departureDate !== '') {
    const parsed = new Date(departureDate);
    if (Number.isNaN(parsed.getTime())) {
      return { error: 'Invalid departureDate format', fields: ['departureDate'] };
    }
    // Match records where departureTime falls on that calendar date in UTC
    const startOfDay = new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
    const startOfNextDay = new Date(startOfDay);
    startOfNextDay.setUTCDate(startOfNextDay.getUTCDate() + 1);
    filter.departureTime = { $gte: startOfDay, $lt: startOfNextDay };
  }

  if (minPriceParsed.provided || maxPriceParsed.provided) {
    filter.pricePerPerson = {};
    if (minPriceParsed.provided) filter.pricePerPerson.$gte = minPriceParsed.value;
    if (maxPriceParsed.provided) filter.pricePerPerson.$lte = maxPriceParsed.value;
  }

  // Build sort
  const sortField = sortBy === 'price' ? 'pricePerPerson' : 'departureTime';
  const sortDir = sortOrder === 'desc' ? -1 : 1;
  const sort = { [sortField]: sortDir };

  return { filter, pagination, sort };
}

/**
 * Validates transportation create/update payload.
 */
function validateTransportationPayload(body, { isUpdate = false } = {}) {
  const {
    type,
    carrierName,
    origin,
    destination,
    departureTime,
    arrivalTime,
    pricePerPerson,
    destinationId,
    duration,
    availableSeats,
    vehicleClass,
    image,
    isAvailable,
    isActive,
  } = body;
  const errors = [];
  const fields = [];
  const data = {};

  if (!isUpdate || type !== undefined) {
    if (!isNonEmptyString(type) || !VALID_TYPES.includes(type)) {
      errors.push(`type must be one of: ${VALID_TYPES.join(', ')}`);
      fields.push('type');
    } else {
      data.type = type;
    }
  }

  if (!isUpdate || carrierName !== undefined) {
    if (!isNonEmptyString(carrierName)) {
      errors.push('carrierName is required');
      fields.push('carrierName');
    } else {
      data.carrierName = carrierName.trim();
    }
  }

  if (!isUpdate || origin !== undefined) {
    if (!isNonEmptyString(origin)) {
      errors.push('origin is required');
      fields.push('origin');
    } else {
      data.origin = origin.trim();
    }
  }

  if (!isUpdate || destination !== undefined) {
    if (!isNonEmptyString(destination)) {
      errors.push('destination is required');
      fields.push('destination');
    } else {
      data.destination = destination.trim();
    }
  }

  let depDate = null;
  let arrDate = null;

  if (!isUpdate || departureTime !== undefined) {
    if (departureTime === undefined || departureTime === null || departureTime === '') {
      errors.push('departureTime is required');
      fields.push('departureTime');
    } else {
      depDate = new Date(departureTime);
      if (Number.isNaN(depDate.getTime())) {
        errors.push('departureTime must be a valid date');
        fields.push('departureTime');
        depDate = null;
      } else {
        data.departureTime = depDate;
      }
    }
  }

  if (!isUpdate || arrivalTime !== undefined) {
    if (arrivalTime === undefined || arrivalTime === null || arrivalTime === '') {
      errors.push('arrivalTime is required');
      fields.push('arrivalTime');
    } else {
      arrDate = new Date(arrivalTime);
      if (Number.isNaN(arrDate.getTime())) {
        errors.push('arrivalTime must be a valid date');
        fields.push('arrivalTime');
        arrDate = null;
      } else {
        data.arrivalTime = arrDate;
      }
    }
  }

  // Validate arrivalTime > departureTime only when both are present and valid
  if (depDate && arrDate && arrDate <= depDate) {
    errors.push('arrivalTime must be after departureTime');
    fields.push('arrivalTime');
  }

  if (!isUpdate || pricePerPerson !== undefined) {
    const priceNum = (pricePerPerson === '' || pricePerPerson === null || pricePerPerson === undefined)
      ? NaN
      : Number(pricePerPerson);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      errors.push('pricePerPerson must be a non-negative number');
      fields.push('pricePerPerson');
    } else {
      data.pricePerPerson = priceNum;
    }
  }

  if (destinationId !== undefined) {
    if (destinationId === null || destinationId === '') {
      data.destinationId = null;
    } else if (!isValidObjectId(destinationId)) {
      errors.push('Invalid destinationId format');
      fields.push('destinationId');
    } else {
      data.destinationId = destinationId;
    }
  }

  if (duration !== undefined) {
    data.duration = typeof duration === 'string' ? duration.trim() : '';
  }

  if (availableSeats !== undefined && availableSeats !== '') {
    const seatsNum = Number(availableSeats);
    if (!Number.isInteger(seatsNum) || seatsNum < 0) {
      errors.push('availableSeats must be a non-negative integer');
      fields.push('availableSeats');
    } else {
      data.availableSeats = seatsNum;
    }
  }

  if (vehicleClass !== undefined) {
    data.vehicleClass = typeof vehicleClass === 'string' ? vehicleClass.trim() : '';
  }

  if (image !== undefined) {
    data.image = typeof image === 'string' ? image.trim() : '';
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
 * Shared handler for GET /api/transportation and GET /api/transportation/search
 * Requirements: 5.1–5.6
 */
async function listTransportation(req, res, next) {
  try {
    const built = buildTransportationQuery(req.query);
    if (built.error) {
      return res.status(400).json({
        success: false,
        message: built.error,
        fields: built.fields,
      });
    }

    const { filter, pagination, sort } = built;
    const { page, limit, skip } = pagination;

    const [records, total] = await Promise.all([
      Transportation.find(filter)
        .populate('destinationId', 'name country')
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Transportation.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: records,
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
 * GET /api/transportation
 */
const getAll = listTransportation;

/**
 * GET /api/transportation/search
 */
const search = listTransportation;

/**
 * GET /api/transportation/:id
 */
async function getById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid transportation ID format', fields: ['id'] });
    }
    const record = await Transportation.findById(req.params.id).populate('destinationId', 'name country');
    if (!record) return res.status(404).json({ success: false, message: 'Transportation record not found' });
    return res.status(200).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/transportation  (Admin only)
 * Requirements: 5.1, 14.5
 */
async function create(req, res, next) {
  try {
    const { errors, fields, data } = validateTransportationPayload(req.body, { isUpdate: false });
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.join(', '),
        fields,
      });
    }

    const created = await Transportation.create(data);
    const record = await Transportation.findById(created._id).populate('destinationId', 'name country');
    return res.status(201).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/transportation/:id  (Admin only)
 */
async function update(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid transportation ID format', fields: ['id'] });
    }

    const { errors, fields, data } = validateTransportationPayload(req.body, { isUpdate: true });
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

    const record = await Transportation.findByIdAndUpdate(
      req.params.id,
      data,
      { new: true, runValidators: true }
    ).populate('destinationId', 'name country');

    if (!record) return res.status(404).json({ success: false, message: 'Transportation record not found' });
    return res.status(200).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/transportation/:id  (Admin only)
 */
async function remove(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid transportation ID format', fields: ['id'] });
    }

    const record = await Transportation.findByIdAndDelete(req.params.id);
    if (!record) return res.status(404).json({ success: false, message: 'Transportation record not found' });
    return res.status(200).json({ success: true, message: 'Transportation record deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, search, getById, create, update, remove };
