const router = require('express').Router();
const { protect } = require('../middleware/auth');
const c = require('../controllers/cartController');

router.use(protect);
router.get('/', c.getCart);
router.post('/', c.addToCart);
router.put('/:itemId', c.updateItem);
router.delete('/:itemId', c.removeItem);

module.exports = router;
