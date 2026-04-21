const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const config = require('./config');
const { initFirebase } = require('./config/firebase');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth');
const questionRoutes = require('./routes/questions');
const userRoutes = require('./routes/users');
const adminRoutes = require('./routes/admin');
const scoresRoutes = require('./routes/scores');

const app = express();

// CORS
app.use(cors({
  origin: config.CORS_ORIGIN,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Body parser - 10kb limit
app.use(express.json({ limit: '10kb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', env: config.NODE_ENV, timestamp: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/questions', questionRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/scores', scoresRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// Global error handler
app.use(errorHandler);

const startServer = async () => {
  try {
    initFirebase();
    await mongoose.connect(config.MONGODB_URI);
    console.log(`[DB] Connected to MongoDB (${config.NODE_ENV})`);
    app.listen(config.PORT, () => {
      console.log(`[Server] Running on port ${config.PORT} in ${config.NODE_ENV} mode`);
    });
  } catch (err) {
    console.error('[Server] Startup failed:', err.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
