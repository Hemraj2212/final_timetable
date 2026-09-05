const mongoose = require('mongoose');

const SlotSchema = new mongoose.Schema({
  label: { type: String, required: true },
  start: { type: String, required: true },
  end: { type: String, required: true }
});

const BreakSchema = new mongoose.Schema({
  afterPeriod: { type: Number, required: true },
  label: { type: String, default: 'Break' },
  start: String,
  end: String
});

const TimetableSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  institutionName: { type: String, required: [true, 'Institution name is required'], trim: true },
  institutionType: { type: String, enum: ['School', 'College'], default: 'College' },
  department: { type: String, default: 'Computer Engineering' },
  semester: { type: String, default: 'Semester V' },
  academicYear: { type: String, default: '2025-26' },
  workingDays: { type: Number, default: 6 },
  numClasses: { type: Number, default: 3 },
  numDivisions: { type: Number, default: 2 },
  numBatchesPerDiv: { type: Number, default: 3 },
  studentsPerDiv: { type: Number, default: 60 },
  startingRoom: { type: Number, default: 301 },
  subjects: [{
    code: String,
    name: String,
    type: { type: String, enum: ['Lecture', 'Practical Lab', 'Tutorial'], default: 'Lecture' },
    periodsPerWeek: Number,
    credits: Number
  }],
  teachers: [{
    name: String,
    designation: String,
    subject: String
  }],
  slots: [SlotSchema],
  breaks: [BreakSchema],
  generatedData: { type: mongoose.Schema.Types.Mixed },
  generatedAt: { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model('Timetable', TimetableSchema);
