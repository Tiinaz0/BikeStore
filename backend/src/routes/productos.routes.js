const express = require('express');
const controller = require('../controllers/productos.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');
const { uploadProductoImagen } = require('../middlewares/upload.middleware');

const router = express.Router();

// Todo lo de este archivo es solo para administradores
router.use(authenticate, authorize('admin'));

router.get('/', controller.list);
router.get('/:id', controller.getById);
router.post('/', uploadProductoImagen, controller.create);
router.put('/:id', uploadProductoImagen, controller.update);
router.patch('/:id/estado', controller.setEstado);

module.exports = router;