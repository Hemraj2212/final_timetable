// ============================================================
//  Subject Controller — Full CRUD
// ============================================================
const Subject = require('../models/Subject');

// @desc    Get all subjects
// @route   GET /api/subjects
// @access  Public
exports.getAllSubjects = async (req, res, next) => {
    try {
        const subjects = await Subject.find().sort({ name: 1 }).select('-__v');
        res.status(200).json({ success: true, count: subjects.length, data: subjects });
    } catch (err) {
        next(err);
    }
};

// @desc    Get single subject
// @route   GET /api/subjects/:id
// @access  Public
exports.getSubjectById = async (req, res, next) => {
    try {
        const subject = await Subject.findById(req.params.id).select('-__v');
        if (!subject) {
            return res.status(404).json({ success: false, error: 'Subject not found' });
        }
        res.status(200).json({ success: true, data: subject });
    } catch (err) {
        next(err);
    }
};

// @desc    Create subject
// @route   POST /api/subjects
// @access  Public
exports.createSubject = async (req, res, next) => {
    try {
        const subject = await Subject.create(req.body);
        res.status(201).json({ success: true, message: 'Subject added!', data: subject });
    } catch (err) {
        next(err);
    }
};

// @desc    Update subject
// @route   PUT /api/subjects/:id
// @access  Public
exports.updateSubject = async (req, res, next) => {
    try {
        const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, {
            new: true, runValidators: true
        });
        if (!subject) {
            return res.status(404).json({ success: false, error: 'Subject not found' });
        }
        res.status(200).json({ success: true, message: 'Subject updated!', data: subject });
    } catch (err) {
        next(err);
    }
};

// @desc    Delete subject
// @route   DELETE /api/subjects/:id
// @access  Public
exports.deleteSubject = async (req, res, next) => {
    try {
        const subject = await Subject.findByIdAndDelete(req.params.id);
        if (!subject) {
            return res.status(404).json({ success: false, error: 'Subject not found' });
        }
        res.status(200).json({ success: true, message: 'Subject deleted' });
    } catch (err) {
        next(err);
    }
};
