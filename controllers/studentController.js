const mongoose = require('mongoose');
const Student = require('../models/Student');

const handleStudentError = (res, error, fallbackMessage) => {
  if (error.code === 11000) {
    return res.status(400).json({ message: 'A student with this email already exists' });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: error.message });
  }
  return res.status(500).json({ message: fallbackMessage, error: error.message });
};

/**
 * POST /api/students
 * Add a new student to the directory.
 */
const createStudent = async (req, res) => {
  try {
    const { name, email, age, course, enrollmentDate } = req.body;
    const student = await Student.create({
      name,
      email,
      age,
      course,
      enrollmentDate,
    });

    return res.status(201).json(student);
  } catch (error) {
    return handleStudentError(res, error, 'Failed to create student');
  }
};

/**
 * GET /api/students
 * Get all students, optionally filtering by ?minAge=20.
 */
const getAllStudents = async (req, res) => {
  try {
    const filter = {};
    if (req.query.minAge !== undefined) {
      const minAge = Number(req.query.minAge);
      if (Number.isNaN(minAge)) {
        return res.status(400).json({ message: 'minAge query parameter must be a valid number' });
      }
      filter.age = { $gte: minAge };
    }

    const students = await Student.find(filter).sort({ createdAt: -1 });
    return res.status(200).json(students);
  } catch (error) {
    return handleStudentError(res, error, 'Failed to fetch students');
  }
};

/**
 * GET /api/students/:id
 * Fetch a single student by MongoDB ObjectId.
 */
const getStudentById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid student ID format' });
    }

    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    return res.status(200).json(student);
  } catch (error) {
    return handleStudentError(res, error, 'Failed to fetch student');
  }
};

/**
 * PUT /api/students/:id
 * Update student details using $set.
 */
const updateStudent = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid student ID format' });
    }

    const allowedFields = ['name', 'email', 'age', 'course', 'enrollmentDate'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedStudent) {
      return res.status(404).json({ message: 'Student not found' });
    }

    return res.status(200).json(updatedStudent);
  } catch (error) {
    return handleStudentError(res, error, 'Failed to update student');
  }
};

/**
 * DELETE /api/students/:id
 * Delete a student by ID.
 */
const deleteStudent = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid student ID format' });
    }

    const deletedStudent = await Student.findByIdAndDelete(id);
    if (!deletedStudent) {
      return res.status(404).json({ message: 'Student not found' });
    }

    return res.status(200).json({ message: 'Student deleted successfully', student: deletedStudent });
  } catch (error) {
    return handleStudentError(res, error, 'Failed to delete student');
  }
};

module.exports = {
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deleteStudent,
};
