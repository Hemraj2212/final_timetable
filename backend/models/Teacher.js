const mongoose = require('mongoose');

const TeacherSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Teacher name is required'], trim: true },
  subject: { type: String, trim: true },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String, trim: true },
  department: { type: String, trim: true }
}, { timestamps: true });

module.exports = mongoose.model('Teacher', TeacherSchema);
