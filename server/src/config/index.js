const path = require('path');

const env = process.env.NODE_ENV || 'development';
const envFile = env === 'production' ? '.env.prod' : env === 'test' ? '.env.test' : '.env.dev';

require('dotenv').config({ path: path.resolve(__dirname, '../../../', envFile) });
require('dotenv').config({ path: path.resolve(__dirname, '../../../.env') });

const config = {
  PORT: parseInt(process.env.PORT || '5000', 10),
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/medgrind',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',
  NODE_ENV: process.env.NODE_ENV || 'development',
  FIREBASE: {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
      : undefined,
  },
};

module.exports = config;
