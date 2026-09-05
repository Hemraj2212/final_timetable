const express = require('express');
const router = express.Router();
const { sendTeacherSMS, sendBulkTeachersSMS } = require('../controllers/smsController');

router.post('/send-sms', sendTeacherSMS);
router.post('/send-all-teachers', sendBulkTeachersSMS);

module.exports = router;
