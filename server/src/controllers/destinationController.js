const Destination = require('../models/Destination');
const Hotel = require('../models/Hotel');
const Transportation = require('../models/Transportation');
const {
  escapeRegex,
  isValidObjectId,
  isNonEmptyString,
  normalizeStringArray,
  parsePagination,
  parseOptionalNumber,
} = require('../utils/validators');

/**
 * Builds Mongo filter and pagination options for destination listing/search.
 */
function buildDestinationQuery(query) {
  const { q, country, minCost, maxCost, activity } = query;
  const pagination = parsePagination(query, 20, 100);
  if (pagination.error) {
    return { error: pagination.error, fields: [pagination.field] };
  }

  const minParsed = parseOptionalNumber(minCost, 'minCost');
  if (minParsed.error) return { error: minParsed.error, fields: [minParsed.field] };

  const maxParsed = parseOptionalNumber(maxCost, 'maxCost');
  if (maxParsed.error) return { error: maxParsed.error, fields: [maxParsed.field] };

  if (minParsed.provided && maxParsed.provided && minParsed.value > maxParsed.value) {
    return { error: 'minCost cannot exceed maxCost', fields: ['minCost', 'maxCost'] };
  }

  const filter = { isActive: true };

  if (isNonEmptyString(q)) {
    const pattern = escapeRegex(q.trim());
    filter.$or = [
      { name: { $regex: pattern, $options: 'i' } },
      { description: { $regex: pattern, $options: 'i' } },
      { country: { $regex: pattern, $options: 'i' } },
    ];
  }

  if (isNonEmptyString(country)) {
    filter.country = { $regex: escapeRegex(country.trim()), $options: 'i' };
  }

  if (minParsed.provided || maxParsed.provided) {
    filter.estimatedCost = {};
    if (minParsed.provided) filter.estimatedCost.$gte = minParsed.value;
    if (maxParsed.provided) filter.estimatedCost.$lte = maxParsed.value;
  }

  if (isNonEmptyString(activity)) {
    filter.activities = {
      $elemMatch: { $regex: `^${escapeRegex(activity.trim())}$`, $options: 'i' },
    };
  }

  return { filter, pagination };
}

/**
 * Validates destination create/update payload.
 */
function validateDestinationPayload(body, { isUpdate = false } = {}) {
  const { name, description, country, images, estimatedCost, attractions, activities, isActive } = body;
  const errors = [];
  const fields = [];
  const data = {};

  if (!isUpdate || name !== undefined) {
    if (!isNonEmptyString(name)) {
      errors.push('Destination name is required');
      fields.push('name');
    } else {
      data.name = name.trim();
    }
  }

  if (!isUpdate || description !== undefined) {
    if (!isNonEmptyString(description)) {
      errors.push('Description is required');
      fields.push('description');
    } else {
      data.description = description.trim();
    }
  }

  if (!isUpdate || country !== undefined) {
    if (!isNonEmptyString(country)) {
      errors.push('Country is required');
      fields.push('country');
    } else {
      data.country = country.trim();
    }
  }

  if (!isUpdate || estimatedCost !== undefined) {
    const costNum = estimatedCost === '' || estimatedCost === null || estimatedCost === undefined
      ? NaN
      : Number(estimatedCost);
    if (!Number.isFinite(costNum) || costNum < 0) {
      errors.push('estimatedCost must be a non-negative number');
      fields.push('estimatedCost');
    } else {
      data.estimatedCost = costNum;
    }
  }

  for (const [key, val] of Object.entries({ images, attractions, activities })) {
    const normalized = normalizeStringArray(val);
    if (!normalized.valid) {
      errors.push(`${key} must be an array of strings`);
      fields.push(key);
    } else if (normalized.value !== undefined) {
      data[key] = normalized.value;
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
 * Shared handler for GET /api/destinations and GET /api/destinations/search
 * Query params: q, country, minCost, maxCost, activity, page, limit
 * Requirements: 3.1–3.6
 */
async function listDestinations(req, res, next) {
  try {
    const built = buildDestinationQuery(req.query);
    if (built.error) {
      return res.status(400).json({
        success: false,
        message: built.error,
        fields: built.fields,
      });
    }

    const { filter, pagination } = built;
    const { page, limit, skip } = pagination;

    const [destinations, total] = await Promise.all([
      Destination.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Destination.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      data: destinations,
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
 * GET /api/destinations
 */
const getAll = listDestinations;

/**
 * GET /api/destinations/search
 */
const search = listDestinations;

/**
 * GET /api/destinations/:id
 */
async function getById(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid destination ID format', fields: ['id'] });
    }
    const dest = await Destination.findById(req.params.id);
    if (!dest) {
      return res.status(404).json({ success: false, message: 'Destination not found' });
    }
    return res.status(200).json({ success: true, data: dest });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/destinations  (Admin only)
 * Requirements: 14.3
 */
async function create(req, res, next) {
  try {
    const { errors, fields, data } = validateDestinationPayload(req.body, { isUpdate: false });
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.join(', '),
        fields,
      });
    }

    const dest = await Destination.create(data);
    return res.status(201).json({ success: true, data: dest });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/destinations/:id  (Admin only)
 */
async function update(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid destination ID format', fields: ['id'] });
    }

    const { errors, fields, data } = validateDestinationPayload(req.body, { isUpdate: true });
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

    const dest = await Destination.findByIdAndUpdate(
      req.params.id,
      data,
      { new: true, runValidators: true }
    );
    if (!dest) return res.status(404).json({ success: false, message: 'Destination not found' });
    return res.status(200).json({ success: true, data: dest });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/destinations/:id  (Admin only)
 * Cascades: removes all Hotels and Transportation linked to this destination.
 * Requirement: 14.8
 */
async function remove(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid destination ID format', fields: ['id'] });
    }

    const dest = await Destination.findByIdAndDelete(req.params.id);
    if (!dest) return res.status(404).json({ success: false, message: 'Destination not found' });

    // Cascade delete
    await Promise.all([
      Hotel.deleteMany({ destinationId: req.params.id }),
      Transportation.deleteMany({ destinationId: req.params.id }),
    ]);

    return res.status(200).json({ success: true, message: 'Destination and related records deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getAll, search, getById, create, update, remove };
