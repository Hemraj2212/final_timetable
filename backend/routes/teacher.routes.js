// ============================================================
//  Teacher Routes — uses Controller
// ============================================================
const express = require('express');
const router = express.Router();
const {
  getAllTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  deleteTeacher
} = require('../controllers/teacherController');
const { validateTeacher } = require('../middleware/validate');

router.route('/')
  .get(getAllTeachers)
  .post(validateTeacher, createTeacher);

router.route('/:id')
  .get(getTeacherById)
  .put(validateTeacher, updateTeacher)
  .delete(deleteTeacher);

module.exports = router;
