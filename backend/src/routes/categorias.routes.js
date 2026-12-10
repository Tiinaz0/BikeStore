const express = require('express');
const controller = require('../controllers/categorias.controller');

const router = express.Router();

// Pública: el catálogo y el formulario de productos necesitan las categorías
router.get('/', controller.list);

module.exports = router;