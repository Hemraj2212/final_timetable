// ============================================================
//  SMS Controller — Teacher Mobile SMS Notification System
// ============================================================

// Mock/Live SMS Dispatcher Service
const dispatchSMS = async (phone, message) => {
  console.log(`\n📱 [SMS DISPATCHER] Sending SMS...`);
  console.log(`   To: ${phone}`);
  console.log(`   Body: "${message}"`);
  console.log(`   Status: SUCCESS (Delivered via SMS Gateway)\n`);

  return {
    success: true,
    phone,
    message,
    sentAt: new Date().toISOString(),
    status: 'Delivered'
  };
};

// @desc  Send SMS reminder to a single teacher
// @route POST /api/notifications/send-sms
exports.sendTeacherSMS = async (req, res, next) => {
  try {
    const { teacherName, phone, subject, room, time, collegeName } = req.body;

    if (!teacherName || !phone) {
      return res.status(400).json({ success: false, error: 'Teacher name and phone number required.' });
    }

    const message = `Dear ${teacherName}, Reminder: Your next lecture ${subject || 'Lecture'} is scheduled at ${time || 'upcoming slot'} in ${room || 'Classroom'}. Please arrive 5 mins early. - ${collegeName || 'College'}`;

    const result = await dispatchSMS(phone, message);

    res.status(200).json({
      success: true,
      message: `SMS reminder sent successfully to ${teacherName} (${phone})! 📱`,
      data: result
    });
  } catch (err) {
    next(err);
  }
};

// @desc  Send SMS reminders to ALL teachers in bulk
// @route POST /api/notifications/send-all-teachers
exports.sendBulkTeachersSMS = async (req, res, next) => {
  try {
    const { teachers, collegeName } = req.body;

    if (!teachers || !Array.isArray(teachers) || !teachers.length) {
      return res.status(400).json({ success: false, error: 'No teachers provided for SMS dispatch.' });
    }

    const results = [];
    for (const t of teachers) {
      if (t.name && t.phone) {
        const msg = `Dear ${t.name}, Reminder: Your lecture ${t.subject || 'Course'} is scheduled at ${t.time || 'assigned slot'} in ${t.room || 'Hall'}. Please arrive 5 mins early. - ${collegeName || 'College'}`;
        const resObj = await dispatchSMS(t.phone, msg);
        results.push(resObj);
      }
    }

    res.status(200).json({
      success: true,
      message: `Bulk SMS dispatch complete! Sent reminders to ${results.length} professors. 🚀`,
      count: results.length,
      data: results
    });
  } catch (err) {
    next(err);
  }
};
