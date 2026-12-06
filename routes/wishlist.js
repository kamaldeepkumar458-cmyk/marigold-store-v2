const router = require('express').Router();
const { protect } = require('../middleware/auth');
const c = require('../controllers/cartController');

router.use(protect);
router.get('/', c.getWishlist);
router.post('/:productId', c.addWishlist);
router.delete('/:productId', c.removeWishlist);

module.exports = router;
