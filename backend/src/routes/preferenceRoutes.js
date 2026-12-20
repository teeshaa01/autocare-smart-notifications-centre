const express = require('express');
const { getPreferences, updatePreferences } = require('../controllers/preferenceController');
const { protect } = require('../middleware/authMiddleware');
const { validateUpdatePreferences } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getPreferences);
router.put('/', validateUpdatePreferences, updatePreferences);

module.exports = router;
