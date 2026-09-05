// ============================================================
//  server.js — TimetablePro MEAN Stack App
// ============================================================
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const logger = require('./middleware/logger');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/timetabledb';
const NODE_ENV = process.env.NODE_ENV || 'development';

// ─── Core Middleware ───────────────────
app.use(cors({ origin: '*', methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(logger);

// ─── MongoDB ───────────────────────────
const connectMongo = () => {
  mongoose.connect(MONGO_URI)
    .then(() => console.log('✅ MongoDB connected:', MONGO_URI))
    .catch(err => {
      console.error('⚠️  MongoDB not ready:', err.message);
      console.log('   Retrying in 5 seconds...');
      setTimeout(connectMongo, 5000);
    });
};
connectMongo();

// ─── Routes ────────────────────────────
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/timetables', require('./routes/timetable.routes'));
app.use('/api/subjects', require('./routes/subject.routes'));
app.use('/api/teachers', require('./routes/teacher.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));

// ─── Health ────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: '🚀 TimetablePro API running',
    env: NODE_ENV,
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// ─── Serve Frontend (production) ───────
if (NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../frontend')));
  app.get('*', (req, res) =>
    res.sendFile(path.join(__dirname, '../frontend', 'index.html')));
}

// ─── 404 ───────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route '${req.originalUrl}' not found` });
});

// ─── Error Handler ─────────────────────
app.use(errorHandler);

// ─── Start ─────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 TimetablePro → http://localhost:${PORT}`);
  console.log(`📦 Environment : ${NODE_ENV}\n`);
});
