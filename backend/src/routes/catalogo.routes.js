const express = require('express');
const controller = require('../controllers/productos.controller');

const router = express.Router();

// Públicas: cualquier visitante puede ver el catálogo (RF-01)
router.get('/', controller.listCatalogo);
router.get('/:id', controller.getCatalogoById);

module.exports = router;