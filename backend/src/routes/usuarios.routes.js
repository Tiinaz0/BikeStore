const express = require('express');
const controller = require('../controllers/usuarios.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// Todo lo de este archivo es solo para administradores
router.use(authenticate, authorize('admin'));

router.get('/', controller.list);
router.patch('/:id/estado', controller.setEstado);

module.exports = router;