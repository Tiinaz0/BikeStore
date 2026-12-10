const express = require('express');
const controller = require('../controllers/pedidos.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// Solo los clientes compran y consultan SUS pedidos
router.use(authenticate, authorize('cliente'));

router.post('/', controller.create);
router.get('/:id', controller.getById);

module.exports = router;