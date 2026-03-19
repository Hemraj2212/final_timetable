// ============================================================
//  Request Validation Middleware
// ============================================================

// Validate that institutionName is present when creating a timetable
const validateTimetable = (req, res, next) => {
    const { institutionName } = req.body;
    if (!institutionName || institutionName.trim() === '') {
        return res.status(400).json({
            success: false,
            error: 'Institution name is required'
        });
    }
    next();
};

// Validate subject fields
const validateSubject = (req, res, next) => {
    const { name } = req.body;
    if (!name || name.trim() === '') {
        return res.status(400).json({ success: false, error: 'Subject name is required' });
    }
    next();
};

// Validate teacher fields
const validateTeacher = (req, res, next) => {
    const { name } = req.body;
    if (!name || name.trim() === '') {
        return res.status(400).json({ success: false, error: 'Teacher name is required' });
    }
    next();
};

module.exports = { validateTimetable, validateSubject, validateTeacher };
