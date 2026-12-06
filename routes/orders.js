const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const c = require('../controllers/orderController');

router.use(protect);
router.post('/', c.createOrder);
router.get('/my', c.myOrders);
router.get('/admin/all', adminOnly, c.adminList);
router.get('/:id', c.getOrder);
router.put('/:id/cancel', c.cancelOrder);
router.put('/:id/status', adminOnly, c.updateStatus);

module.exports = router;
