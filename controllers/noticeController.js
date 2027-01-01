const mongoose = require('mongoose');
const Notice = require('../models/Notice');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const handleControllerError = (res, error, fallbackMessage) => {
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  return res.status(500).json({ message: fallbackMessage, error: error.message });
};

/**
 * GET /api/notices
 * Retrieve all notices/events sorted by upcoming date.
 */
const getAllNotices = async (req, res) => {
  try {
    const notices = await Notice.find().sort({ date: 1, createdAt: -1 });
    return res.status(200).json(notices);
  } catch (error) {
    return handleControllerError(res, error, 'Failed to fetch notices');
  }
};

/**
 * GET /api/notices/:id
 * Retrieve a single notice by its MongoDB ObjectId.
 */
const getNoticeById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid notice ID format' });
    }

    const notice = await Notice.findById(id);
    if (!notice) {
      return res.status(404).json({ message: 'Notice not found' });
    }

    return res.status(200).json(notice);
  } catch (error) {
    return handleControllerError(res, error, 'Failed to fetch notice');
  }
};

/**
 * GET /api/notices/category/:category
 * Filter notices by category (case-insensitive).
 */
const getNoticesByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    const categoryRegex = new RegExp(`^${escapeRegex(category.trim())}$`, 'i');
    const notices = await Notice.find({ category: categoryRegex }).sort({ date: 1 });

    if (notices.length === 0) {
      return res.status(404).json({ message: `No notices found in category: ${category}` });
    }

    return res.status(200).json(notices);
  } catch (error) {
    return handleControllerError(res, error, 'Failed to filter notices by category');
  }
};

/**
 * POST /api/notices
 * Create a new notice or club activity.
 */
const createNotice = async (req, res) => {
  try {
    const { title, description, category, clubName, availableSeats, date } = req.body;
    const notice = await Notice.create({
      title,
      description,
      category,
      clubName,
      availableSeats,
      date,
    });

    return res.status(201).json(notice);
  } catch (error) {
    return handleControllerError(res, error, 'Failed to create notice');
  }
};

/**
 * PUT /api/notices/:id
 * Update an existing notice by ID.
 */
const updateNotice = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid notice ID format' });
    }

    const allowedFields = ['title', 'description', 'category', 'clubName', 'availableSeats', 'date'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const updatedNotice = await Notice.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedNotice) {
      return res.status(404).json({ message: 'Notice not found' });
    }

    return res.status(200).json(updatedNotice);
  } catch (error) {
    return handleControllerError(res, error, 'Failed to update notice');
  }
};

/**
 * DELETE /api/notices/:id
 * Delete a notice by ID.
 */
const deleteNotice = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid notice ID format' });
    }

    const deletedNotice = await Notice.findByIdAndDelete(id);
    if (!deletedNotice) {
      return res.status(404).json({ message: 'Notice not found' });
    }

    return res.status(200).json({ message: 'Notice deleted successfully', notice: deletedNotice });
  } catch (error) {
    return handleControllerError(res, error, 'Failed to delete notice');
  }
};

module.exports = {
  getAllNotices,
  getNoticeById,
  getNoticesByCategory,
  createNotice,
  updateNotice,
  deleteNotice,
};
