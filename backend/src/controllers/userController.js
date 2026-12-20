const User = require('../models/User');

async function listUsers(_req, res, next) {
  try {
    const users = await User.find()
      .select('_id name email role vehicles')
      .sort({ role: 1, name: 1 })
      .lean();

    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { listUsers };
