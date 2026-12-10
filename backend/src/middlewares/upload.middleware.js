const fs = require('fs');
const path = require('path');
const multer = require('multer');
const AppError = require('../utils/AppError');

const UPLOADS_ROOT = path.join(__dirname, '..', '..', 'uploads');
const UPLOAD_DIR = path.join(UPLOADS_ROOT, 'equipos');
const PRODUCTOS_DIR = path.join(UPLOADS_ROOT, 'productos');

const ALLOWED_MIME = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};
const MAX_SIZE = 2 * 1024 * 1024;

function fileFilter(req, file, cb) {
    if (!ALLOWED_MIME[file.mimetype]) {
        return cb(new AppError('Formato de imagen no permitido (solo jpg, png, webp)', 400));
    }
    cb(null, true);
}

// Crea un middleware de multer que guarda la imagen (campo "imagen") en la carpeta indicada
function createImageUploader(dir) {
    fs.mkdirSync(dir, { recursive: true });

    const storage = multer.diskStorage({
        destination: (req, file, cb) => cb(null, dir),
        filename: (req, file, cb) => {
            const ext = ALLOWED_MIME[file.mimetype];
            const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${ext}`;
            cb(null, uniqueName);
        }
    });

    return multer({
        storage,
        fileFilter,
        limits: { fileSize: MAX_SIZE }
    }).single('imagen');
}

const uploadEquipoImagen = createImageUploader(UPLOAD_DIR);
const uploadProductoImagen = createImageUploader(PRODUCTOS_DIR);

module.exports = { uploadEquipoImagen, uploadProductoImagen, UPLOAD_DIR, PRODUCTOS_DIR };