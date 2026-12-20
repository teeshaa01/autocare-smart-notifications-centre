const express = require('express');
const { listUsers } = require('../controllers/userController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);
router.get('/', authorizeRoles('admin'), listUsers);

module.exports = router;
