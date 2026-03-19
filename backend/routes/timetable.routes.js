// ============================================================
//  Timetable Routes — Protected by JWT
// ============================================================
const express = require('express');
const router = express.Router();
const {
  getAllTimetables, getTimetableById,
  createTimetable, updateTimetable, deleteTimetable
} = require('../controllers/timetableController');
const { validateTimetable } = require('../middleware/validate');
const { protect } = require('../middleware/auth');

// All timetable routes require login
router.use(protect);

router.route('/')
  .get(getAllTimetables)
  .post(validateTimetable, createTimetable);

router.route('/:id')
  .get(getTimetableById)
  .put(validateTimetable, updateTimetable)
  .delete(deleteTimetable);

module.exports = router;
