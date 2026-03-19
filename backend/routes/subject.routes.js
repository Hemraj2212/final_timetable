// ============================================================
//  Subject Routes — uses Controller
// ============================================================
const express = require('express');
const router = express.Router();
const {
  getAllSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject
} = require('../controllers/subjectController');
const { validateSubject } = require('../middleware/validate');

router.route('/')
  .get(getAllSubjects)
  .post(validateSubject, createSubject);

router.route('/:id')
  .get(getSubjectById)
  .put(validateSubject, updateSubject)
  .delete(deleteSubject);

module.exports = router;
