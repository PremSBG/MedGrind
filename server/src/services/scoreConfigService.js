const ScoreConfig = require('../models/ScoreConfig');

// Get (or seed) the singleton score config
const getConfig = async () => {
  let config = await ScoreConfig.findOne({ singleton: 'default' });
  if (!config) {
    config = await ScoreConfig.create({ singleton: 'default' });
  }
  return config;
};

// Admin: update point values
const updateConfig = async (updates, adminUserId) => {
  const config = await getConfig();
  if (updates.points) {
    for (const [key, val] of Object.entries(updates.points)) {
      if (config.points[key] !== undefined) {
        config.points[key] = val;
      }
    }
  }
  if (updates.descriptions) {
    for (const [key, val] of Object.entries(updates.descriptions)) {
      if (config.descriptions[key] !== undefined) {
        config.descriptions[key] = val;
      }
    }
  }
  config.lastUpdatedBy = adminUserId;
  config.markModified('points');
  config.markModified('descriptions');
  await config.save();
  return config;
};

// Get live point values object (used by pointsEngine)
const getPointValues = async () => {
  const config = await getConfig();
  return config.points;
};

module.exports = { getConfig, updateConfig, getPointValues };
