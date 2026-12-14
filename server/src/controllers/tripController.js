const Trip = require('../models/Trip');
const Destination = require('../models/Destination');
const {
  isValidObjectId,
  isNonEmptyString,
  parsePagination,
  isDateInPast,
} = require('../utils/validators');

const ALLOWED_SORT_FIELDS = new Set(['createdAt', 'departureDate', 'returnDate', 'budget', 'title']);
const ALLOWED_STATUSES = new Set(['planning', 'upcoming', 'completed', 'cancelled']);

/**
 * GET /api/trips
 * Returns paginated list of trips owned by the authenticated user.
 * Supports optional sorting (sortBy, order) and filtering (status, destinationId).
 * Requirements: 4.6
 */
async function list(req, res, next) {
  try {
    const pagination = parsePagination(req.query, 20, 100);
    if (pagination.error) {
      return res.status(400).json({
        success: false,
        message: pagination.error,
        fields: [pagination.field],
      });
    }

    const { sortBy = 'createdAt', order = 'desc', status, destinationId } = req.query;
    if (!ALLOWED_SORT_FIELDS.has(sortBy)) {
      return res.status(400).json({
        success: false,
        message: `sortBy must be one of: ${Array.from(ALLOWED_SORT_FIELDS).join(', ')}`,
        fields: ['sortBy'],
      });
    }
    if (order !== 'asc' && order !== 'desc') {
      return res.status(400).json({
        success: false,
        message: 'order must be asc or desc',
        fields: ['order'],
      });
    }

    const filter = { userId: req.user._id };

    if (status !== undefined && status !== '') {
      if (!ALLOWED_STATUSES.has(status)) {
        return res.status(400).json({
          success: false,
          message: `status must be one of: ${Array.from(ALLOWED_STATUSES).join(', ')}`,
          fields: ['status'],
        });
      }
      filter.status = status;
    }

    if (destinationId !== undefined && destinationId !== '') {
      if (!isValidObjectId(destinationId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid destinationId format',
          fields: ['destinationId'],
        });
      }
      filter.destinationId = destinationId;
    }

    const { page, limit, skip } = pagination;
    const sortSpec = { [sortBy]: order === 'asc' ? 1 : -1 };

    const [trips, total] = await Promise.all([
      Trip.find(filter)
        .populate('destinationId', 'name country images estimatedCost')
        .sort(sortSpec)
        .skip(skip)
        .limit(limit),
      Trip.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: trips,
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
 * GET /api/trips/:id
 * Returns a single trip owned by the authenticated user.
 * Requirements: 4.1–4.8
 */
async function getById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid trip ID format', fields: ['id'] });
    }

    const trip = await Trip.findOne({ _id: req.params.id, userId: req.user._id })
      .populate('destinationId', 'name country images estimatedCost');

    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    return res.status(200).json({ success: true, data: trip });
  } catch (err) {
    next(err);
  }
}

/**
 * Validates trip creation/update payload.
 * @param {object} body - Request body
 * @param {boolean} isUpdate - Whether this is a partial update
 */
function validateTripPayload(body, { isUpdate = false } = {}) {
  const { destinationId, departureDate, returnDate, travelers, budget, title, status } = body;
  const errors = [];
  const fields = [];
  const data = {};

  // destinationId
  if (!isUpdate || destinationId !== undefined) {
    if (!destinationId || !isValidObjectId(destinationId)) {
      errors.push('Valid destinationId is required');
      fields.push('destinationId');
    } else {
      data.destinationId = destinationId;
    }
  }

  // departureDate
  if (!isUpdate || departureDate !== undefined) {
    if (!departureDate) {
      errors.push('departureDate is required');
      fields.push('departureDate');
    } else {
      const depDate = new Date(departureDate);
      if (Number.isNaN(depDate.getTime())) {
        errors.push('departureDate is not a valid date');
        fields.push('departureDate');
      } else if (isDateInPast(depDate)) {
        errors.push('departureDate cannot be in the past');
        fields.push('departureDate');
      } else {
        data.departureDate = depDate;
      }
    }
  }

  // returnDate — validate after departureDate so we can compare
  if (!isUpdate || returnDate !== undefined) {
    if (!returnDate) {
      errors.push('returnDate is required');
      fields.push('returnDate');
    } else {
      const retDate = new Date(returnDate);
      if (Number.isNaN(retDate.getTime())) {
        errors.push('returnDate is not a valid date');
        fields.push('returnDate');
      } else {
        // Only compare if departureDate is also valid
        const depDate = data.departureDate || (departureDate ? new Date(departureDate) : null);
        if (depDate && !Number.isNaN(depDate.getTime()) && retDate <= depDate) {
          errors.push('returnDate must be after departureDate');
          fields.push('returnDate');
        } else {
          data.returnDate = retDate;
        }
      }
    }
  }

  // travelers
  if (!isUpdate || travelers !== undefined) {
    const travelersNum = Number(travelers);
    if (travelers === undefined || travelers === null || travelers === '') {
      errors.push('travelers is required');
      fields.push('travelers');
    } else if (!Number.isInteger(travelersNum) || travelersNum < 1) {
      errors.push('travelers must be a positive integer');
      fields.push('travelers');
    } else {
      data.travelers = travelersNum;
    }
  }

  // budget
  if (!isUpdate || budget !== undefined) {
    if (budget === undefined || budget === null || budget === '') {
      errors.push('budget is required');
      fields.push('budget');
    } else {
      const budgetNum = Number(budget);
      if (!Number.isFinite(budgetNum) || budgetNum < 0) {
        errors.push('budget must be a non-negative number');
        fields.push('budget');
      } else {
        data.budget = budgetNum;
      }
    }
  }

  // title (optional)
  if (title !== undefined) {
    if (isUpdate && title === '') {
      data.title = '';
    } else if (!isNonEmptyString(title)) {
      errors.push('title must be a non-empty string');
      fields.push('title');
    } else {
      data.title = title.trim();
    }
  }

  // status (optional, validated against enum)
  if (status !== undefined) {
    if (!ALLOWED_STATUSES.has(status)) {
      errors.push(`status must be one of: ${Array.from(ALLOWED_STATUSES).join(', ')}`);
      fields.push('status');
    } else {
      data.status = status;
    }
  }

  return { errors, fields, data };
}

/**
 * POST /api/trips
 * Creates a new trip for the authenticated user.
 * Requirements: 7.3
 */
async function create(req, res, next) {
  try {
    const { errors, fields, data } = validateTripPayload(req.body, { isUpdate: false });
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

    // userId always comes from the authenticated user, never from body
    data.userId = req.user._id;

    const created = await Trip.create(data);
    const trip = await Trip.findById(created._id).populate('destinationId', 'name country images estimatedCost');

    return res.status(201).json({ success: true, data: trip });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/trips/:id
 * Partially updates a trip owned by the authenticated user.
 * Requirements: 7.4
 */
async function update(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid trip ID format', fields: ['id'] });
    }

    const existing = await Trip.findOne({ _id: req.params.id, userId: req.user._id });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    const { errors, fields, data } = validateTripPayload(req.body, { isUpdate: true });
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

    // Verify destination exists if destinationId is being updated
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

    // userId cannot be changed
    delete data.userId;

    // Cross-field date check: use incoming dates where provided, fall back to existing document dates
    const effectiveDeparture = data.departureDate ?? existing.departureDate;
    const effectiveReturn = data.returnDate ?? existing.returnDate;
    if (effectiveReturn <= effectiveDeparture) {
      return res.status(400).json({
        success: false,
        message: 'returnDate must be after departureDate',
        fields: ['returnDate'],
      });
    }

    const trip = await Trip.findByIdAndUpdate(
      req.params.id,
      data,
      { new: true, runValidators: true }
    ).populate('destinationId', 'name country images estimatedCost');

    return res.status(200).json({ success: true, data: trip });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/trips/:id
 * Deletes a trip owned by the authenticated user.
 * Requirements: 7.5
 */
async function remove(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid trip ID format', fields: ['id'] });
    }

    const trip = await Trip.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!trip) {
      return res.status(404).json({ success: false, message: 'Trip not found' });
    }

    return res.status(200).json({ success: true, message: 'Trip deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, remove };
