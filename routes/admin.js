const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const { stats } = require('../controllers/orderController');

router.get('/stats', protect, adminOnly, stats);

module.exports = router;
