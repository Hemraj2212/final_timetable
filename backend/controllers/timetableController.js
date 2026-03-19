// ============================================================
//  Timetable Controller — Full CRUD (per-user)
// ============================================================
const Timetable = require('../models/Timetable');

// @desc  Get all timetables for logged-in user
// @route GET /api/timetables
exports.getAllTimetables = async (req, res, next) => {
    try {
        const timetables = await Timetable.find({ user: req.user._id })
            .sort({ createdAt: -1 }).select('-__v -generatedData');
        res.status(200).json({ success: true, count: timetables.length, data: timetables });
    } catch (err) { next(err); }
};

// @desc  Get single timetable (must belong to user)
// @route GET /api/timetables/:id
exports.getTimetableById = async (req, res, next) => {
    try {
        const tt = await Timetable.findOne({ _id: req.params.id, user: req.user._id }).select('-__v');
        if (!tt) return res.status(404).json({ success: false, error: 'Timetable not found' });
        res.status(200).json({ success: true, data: tt });
    } catch (err) { next(err); }
};

// @desc  Create timetable
// @route POST /api/timetables
exports.createTimetable = async (req, res, next) => {
    try {
        const tt = await Timetable.create({ ...req.body, user: req.user._id });
        res.status(201).json({ success: true, message: 'Timetable saved successfully! 🎉', data: tt });
    } catch (err) { next(err); }
};

// @desc  Update timetable
// @route PUT /api/timetables/:id
exports.updateTimetable = async (req, res, next) => {
    try {
        const tt = await Timetable.findOneAndUpdate(
            { _id: req.params.id, user: req.user._id },
            req.body, { new: true, runValidators: true }
        );
        if (!tt) return res.status(404).json({ success: false, error: 'Timetable not found' });
        res.status(200).json({ success: true, message: 'Timetable updated!', data: tt });
    } catch (err) { next(err); }
};

// @desc  Delete timetable
// @route DELETE /api/timetables/:id
exports.deleteTimetable = async (req, res, next) => {
    try {
        const tt = await Timetable.findOneAndDelete({ _id: req.params.id, user: req.user._id });
        if (!tt) return res.status(404).json({ success: false, error: 'Timetable not found' });
        res.status(200).json({ success: true, message: 'Timetable deleted successfully' });
    } catch (err) { next(err); }
};
