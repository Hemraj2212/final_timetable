const mongoose = require('mongoose');

const SubjectSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Subject name is required'], trim: true },
  code: { type: String, trim: true },
  periodsPerWeek: { type: Number, default: 5, min: 1, max: 30 },
  color: { type: String, default: '#4f86c6' }
}, { timestamps: true });

module.exports = mongoose.model('Subject', SubjectSchema);
