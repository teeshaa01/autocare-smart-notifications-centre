const express = require('express');
const {
  getVapidPublicKey,
  getSubscriptionStatus,
  subscribe,
  unsubscribe,
} = require('../controllers/pushController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/vapid-public-key', getVapidPublicKey);
router.get('/status', protect, getSubscriptionStatus);
router.post('/subscribe', protect, subscribe);
router.delete('/unsubscribe', protect, unsubscribe);

module.exports = router;
