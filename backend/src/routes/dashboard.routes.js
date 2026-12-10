const express = require('express');
const controller = require('../controllers/dashboard.controller');
const { authenticate, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

// El tablero de control y sus informes son solo para administradores
router.use(authenticate, authorize('admin'));

router.get('/', controller.get);
router.get('/export/excel', controller.exportExcel);
router.get('/export/pdf', controller.exportPdf);

module.exports = router;