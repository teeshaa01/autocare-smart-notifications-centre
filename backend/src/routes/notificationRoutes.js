const express = require('express');
const {
  getNotifications,
  getNotificationStats,
  getNotificationById,
  createNotification,
  markNotificationRead,
  markAllAsRead,
  deleteNotification,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');
const {
  validateObjectId,
  validateCreateNotification,
} = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getNotifications);
router.get('/stats', getNotificationStats);
router.patch('/mark-all-read', markAllAsRead);
router.post('/', validateCreateNotification, createNotification);
router.get('/:id', validateObjectId('id'), getNotificationById);
router.patch('/:id/read', validateObjectId('id'), markNotificationRead);
router.delete('/:id', validateObjectId('id'), deleteNotification);

module.exports = router;
