// ============================================================
//  Teacher Controller — Full CRUD
// ============================================================
const Teacher = require('../models/Teacher');

// @desc    Get all teachers
// @route   GET /api/teachers
// @access  Public
exports.getAllTeachers = async (req, res, next) => {
    try {
        const teachers = await Teacher.find().sort({ name: 1 }).select('-__v');
        res.status(200).json({ success: true, count: teachers.length, data: teachers });
    } catch (err) {
        next(err);
    }
};

// @desc    Get single teacher
// @route   GET /api/teachers/:id
// @access  Public
exports.getTeacherById = async (req, res, next) => {
    try {
        const teacher = await Teacher.findById(req.params.id).select('-__v');
        if (!teacher) {
            return res.status(404).json({ success: false, error: 'Teacher not found' });
        }
        res.status(200).json({ success: true, data: teacher });
    } catch (err) {
        next(err);
    }
};

// @desc    Create teacher
// @route   POST /api/teachers
// @access  Public
exports.createTeacher = async (req, res, next) => {
    try {
        const teacher = await Teacher.create(req.body);
        res.status(201).json({ success: true, message: 'Teacher added!', data: teacher });
    } catch (err) {
        next(err);
    }
};

// @desc    Update teacher
// @route   PUT /api/teachers/:id
// @access  Public
exports.updateTeacher = async (req, res, next) => {
    try {
        const teacher = await Teacher.findByIdAndUpdate(req.params.id, req.body, {
            new: true, runValidators: true
        });
        if (!teacher) {
            return res.status(404).json({ success: false, error: 'Teacher not found' });
        }
        res.status(200).json({ success: true, message: 'Teacher updated!', data: teacher });
    } catch (err) {
        next(err);
    }
};

// @desc    Delete teacher
// @route   DELETE /api/teachers/:id
// @access  Public
exports.deleteTeacher = async (req, res, next) => {
    try {
        const teacher = await Teacher.findByIdAndDelete(req.params.id);
        if (!teacher) {
            return res.status(404).json({ success: false, error: 'Teacher not found' });
        }
        res.status(200).json({ success: true, message: 'Teacher deleted' });
    } catch (err) {
        next(err);
    }
};
