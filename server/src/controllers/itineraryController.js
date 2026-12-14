const Itinerary = require('../models/Itinerary');
const Trip = require('../models/Trip');
const { isValidObjectId, isNonEmptyString } = require('../utils/validators');

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Sorts activities in-place by day ascending, then startTime ascending.
 */
function sortActivities(activities) {
  return [...activities].sort((a, b) => {
    if (a.day !== b.day) return a.day - b.day;
    return String(a.startTime).localeCompare(String(b.startTime));
  });
}

/**
 * Formats an itinerary document with sorted activities.
 */
function formatItineraryResponse(itinerary) {
  const obj = itinerary.toObject ? itinerary.toObject() : { ...itinerary };
  obj.activities = sortActivities(obj.activities || []);
  return obj;
}

/**
 * Validates a single activity payload.
 */
function validateActivityPayload(body, { isUpdate = false } = {}) {
  const { day, startTime, title, description, date } = body;
  const errors = [];
  const fields = [];
  const data = {};

  if (!isUpdate || day !== undefined) {
    const dayNum = Number(day);
    if (day === undefined || day === null || day === '') {
      errors.push('day is required');
      fields.push('day');
    } else if (!Number.isInteger(dayNum) || dayNum < 1) {
      errors.push('day must be an integer of at least 1');
      fields.push('day');
    } else {
      data.day = dayNum;
    }
  }

  if (!isUpdate || startTime !== undefined) {
    if (!isNonEmptyString(startTime) || !TIME_REGEX.test(startTime.trim())) {
      errors.push('startTime must be in HH:MM format');
      fields.push('startTime');
    } else {
      data.startTime = startTime.trim();
    }
  }

  if (!isUpdate || title !== undefined) {
    if (!isNonEmptyString(title)) {
      errors.push('title is required');
      fields.push('title');
    } else {
      data.title = title.trim();
    }
  }

  if (description !== undefined) {
    if (typeof description !== 'string') {
      errors.push('description must be a string');
      fields.push('description');
    } else {
      data.description = description.trim();
    }
  }

  if (date !== undefined && date !== '' && date !== null) {
    const parsedDate = new Date(date);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.push('date is not a valid date');
      fields.push('date');
    } else {
      data.date = parsedDate;
    }
  } else if (isUpdate && date === null) {
    data.date = undefined;
  }

  return { errors, fields, data };
}

/**
 * Verifies that tripId is a valid ObjectId and belongs to req.user._id.
 */
async function findOwnedTrip(tripId, userId) {
  if (!isValidObjectId(tripId)) {
    return { status: 400, message: 'Invalid trip ID format', fields: ['tripId'] };
  }
  const trip = await Trip.findOne({ _id: tripId, userId }).populate('destinationId', 'name country');
  if (!trip) {
    return { status: 404, message: 'Trip not found' };
  }
  return { trip };
}

/**
 * POST /api/itineraries
 * Creates a new itinerary for an existing owned trip (with optional activities array).
 * Requirements: 7.1, 7.2
 */
async function create(req, res, next) {
  try {
    const { tripId, activities } = req.body;
    if (!tripId) {
      return res.status(400).json({
        success: false,
        message: 'tripId is required',
        fields: ['tripId'],
      });
    }

    const tripCheck = await findOwnedTrip(tripId, req.user._id);
    if (tripCheck.status) {
      return res.status(tripCheck.status).json({
        success: false,
        message: tripCheck.message,
        ...(tripCheck.fields ? { fields: tripCheck.fields } : {}),
      });
    }

    const existing = await Itinerary.findOne({ tripId });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Itinerary already exists for this trip',
        fields: ['tripId'],
      });
    }

    const validatedActivities = [];
    if (activities !== undefined) {
      if (!Array.isArray(activities)) {
        return res.status(400).json({
          success: false,
          message: 'activities must be an array',
          fields: ['activities'],
        });
      }
      for (const act of activities) {
        const resVal = validateActivityPayload(act || {}, { isUpdate: false });
        if (resVal.errors.length > 0) {
          return res.status(400).json({
            success: false,
            message: resVal.errors.join(', '),
            fields: resVal.fields,
          });
        }
        validatedActivities.push(resVal.data);
      }
    }

    const created = await Itinerary.create({
      tripId,
      userId: req.user._id,
      activities: sortActivities(validatedActivities),
    });

    return res.status(201).json({
      success: true,
      data: formatItineraryResponse(created),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/itineraries/:tripId
 * Retrieves the itinerary for an owned trip with activities sorted by day ascending.
 * Requirements: 7.1, 7.3
 */
async function getByTrip(req, res, next) {
  try {
    const tripCheck = await findOwnedTrip(req.params.tripId, req.user._id);
    if (tripCheck.status) {
      return res.status(tripCheck.status).json({
        success: false,
        message: tripCheck.message,
        ...(tripCheck.fields ? { fields: tripCheck.fields } : {}),
      });
    }

    const itinerary = await Itinerary.findOne({
      tripId: req.params.tripId,
      userId: req.user._id,
    });

    if (!itinerary) {
      return res.status(200).json({
        success: true,
        data: {
          tripId: req.params.tripId,
          userId: req.user._id,
          activities: [],
        },
        trip: tripCheck.trip,
      });
    }

    return res.status(200).json({
      success: true,
      data: formatItineraryResponse(itinerary),
      trip: tripCheck.trip,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/itineraries/:tripId/activities
 * Adds an activity to an owned trip's itinerary (creates itinerary if none exists yet).
 * Requirements: 7.1, 7.2
 */
async function addActivity(req, res, next) {
  try {
    const tripCheck = await findOwnedTrip(req.params.tripId, req.user._id);
    if (tripCheck.status) {
      return res.status(tripCheck.status).json({
        success: false,
        message: tripCheck.message,
        ...(tripCheck.fields ? { fields: tripCheck.fields } : {}),
      });
    }

    const { errors, fields, data } = validateActivityPayload(req.body, { isUpdate: false });
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors.join(', '),
        fields,
      });
    }

    let itinerary = await Itinerary.findOne({ tripId: req.params.tripId, userId: req.user._id });
    if (!itinerary) {
      itinerary = new Itinerary({
        tripId: req.params.tripId,
        userId: req.user._id,
        activities: [],
      });
    }

    itinerary.activities.push(data);
    await itinerary.save();

    const added = itinerary.activities[itinerary.activities.length - 1];
    return res.status(201).json({
      success: true,
      data: formatItineraryResponse(itinerary),
      activity: added,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Shared helper to update an activity subdocument by activity ID for the authenticated user.
 */
async function updateActivityById(activityId, userId, body) {
  const itinerary = await Itinerary.findOne({
    userId,
    'activities._id': activityId,
  });
  if (!itinerary) return null;

  const { errors, fields, data } = validateActivityPayload(body, { isUpdate: true });
  if (errors.length > 0) {
    return { status: 400, message: errors.join(', '), fields };
  }
  if (Object.keys(data).length === 0) {
    return { status: 400, message: 'At least one valid activity field must be provided' };
  }

  const activity = itinerary.activities.id(activityId);
  Object.assign(activity, data);
  await itinerary.save();

  return { itinerary, activity };
}

/**
 * PUT /api/itineraries/activities/:id
 * Edits an existing activity owned by the authenticated user.
 * Requirements: 7.4
 */
async function editActivity(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid activity ID format', fields: ['id'] });
    }

    const result = await updateActivityById(req.params.id, req.user._id, req.body);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Activity not found' });
    }
    if (result.status) {
      return res.status(result.status).json({
        success: false,
        message: result.message,
        ...(result.fields ? { fields: result.fields } : {}),
      });
    }

    return res.status(200).json({
      success: true,
      data: formatItineraryResponse(result.itinerary),
      activity: result.activity,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/itineraries/:id
 * Updates an itinerary (by itinerary ID: replace activities or append/update activity)
 * or updates an activity directly if :id matches an owned activity subdocument ID.
 * Requirements: 7.2, 7.4
 */
async function update(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid itinerary ID format', fields: ['id'] });
    }

    const itinerary = await Itinerary.findOne({ _id: req.params.id, userId: req.user._id });
    if (itinerary) {
      const { activities, activityId } = req.body;

      if (Array.isArray(activities)) {
        const validated = [];
        for (const act of activities) {
          const v = validateActivityPayload(act || {}, { isUpdate: false });
          if (v.errors.length > 0) {
            return res.status(400).json({ success: false, message: v.errors.join(', '), fields: v.fields });
          }
          validated.push(v.data);
        }
        itinerary.activities = sortActivities(validated);
        await itinerary.save();
        return res.status(200).json({ success: true, data: formatItineraryResponse(itinerary) });
      }

      if (activityId) {
        if (!isValidObjectId(activityId)) {
          return res.status(400).json({ success: false, message: 'Invalid activityId format', fields: ['activityId'] });
        }
        const activity = itinerary.activities.id(activityId);
        if (!activity) {
          return res.status(404).json({ success: false, message: 'Activity not found' });
        }
        const v = validateActivityPayload(req.body, { isUpdate: true });
        if (v.errors.length > 0) {
          return res.status(400).json({ success: false, message: v.errors.join(', '), fields: v.fields });
        }
        if (Object.keys(v.data).length === 0) {
          return res.status(400).json({ success: false, message: 'At least one valid activity field must be provided' });
        }
        Object.assign(activity, v.data);
        await itinerary.save();
        return res.status(200).json({ success: true, data: formatItineraryResponse(itinerary), activity });
      }

      // Single activity fields provided -> append activity to itinerary
      const v = validateActivityPayload(req.body, { isUpdate: false });
      if (v.errors.length > 0) {
        return res.status(400).json({ success: false, message: v.errors.join(', '), fields: v.fields });
      }
      itinerary.activities.push(v.data);
      await itinerary.save();
      const added = itinerary.activities[itinerary.activities.length - 1];
      return res.status(200).json({ success: true, data: formatItineraryResponse(itinerary), activity: added });
    }

    // Fallback: :id may be an activity subdocument ID
    const result = await updateActivityById(req.params.id, req.user._id, req.body);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Itinerary or activity not found' });
    }
    if (result.status) {
      return res.status(result.status).json({
        success: false,
        message: result.message,
        ...(result.fields ? { fields: result.fields } : {}),
      });
    }

    return res.status(200).json({
      success: true,
      data: formatItineraryResponse(result.itinerary),
      activity: result.activity,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Shared helper to delete an activity subdocument by activity ID for the authenticated user.
 */
async function removeActivityById(activityId, userId) {
  const itinerary = await Itinerary.findOne({
    userId,
    'activities._id': activityId,
  });
  if (!itinerary) return null;

  itinerary.activities.pull({ _id: activityId });
  await itinerary.save();
  return itinerary;
}

/**
 * DELETE /api/itineraries/activities/:id
 * Deletes an activity from an owned itinerary.
 * Requirements: 7.5
 */
async function deleteActivity(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid activity ID format', fields: ['id'] });
    }

    const itinerary = await removeActivityById(req.params.id, req.user._id);
    if (!itinerary) {
      return res.status(404).json({ success: false, message: 'Activity not found' });
    }

    return res.status(200).json({
      success: true,
      message: 'Activity deleted',
      data: formatItineraryResponse(itinerary),
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/itineraries/:id
 * Deletes an itinerary by ID or deletes an activity if :id matches an owned activity subdocument ID.
 * Requirements: 7.5
 */
async function remove(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid itinerary ID format', fields: ['id'] });
    }

    const deletedItinerary = await Itinerary.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (deletedItinerary) {
      return res.status(200).json({ success: true, message: 'Itinerary deleted' });
    }

    const itinerary = await removeActivityById(req.params.id, req.user._id);
    if (itinerary) {
      return res.status(200).json({
        success: true,
        message: 'Activity deleted',
        data: formatItineraryResponse(itinerary),
      });
    }

    return res.status(404).json({ success: false, message: 'Itinerary or activity not found' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  create,
  getByTrip,
  addActivity,
  editActivity,
  deleteActivity,
  update,
  remove,
};
