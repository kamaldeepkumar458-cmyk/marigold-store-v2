const router = require('express').Router();
const { protect, adminOnly } = require('../middleware/auth');
const c = require('../controllers/productController');

router.get('/', c.listCategories);
router.post('/', protect, adminOnly, c.createCategory);
router.put('/:id', protect, adminOnly, c.updateCategory);
router.delete('/:id', protect, adminOnly, c.deleteCategory);

module.exports = router;
