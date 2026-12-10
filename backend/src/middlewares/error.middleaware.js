const AppError = require("../utils/AppError");

function errorHandler(error, req, res, next) {
    if (error instanceof AppError) {
        return res.status(error.status).json({
            ok: false,
            message: error.message
        });
    }

    // Errores de multer (por ejemplo, imagen demasiado grande)
    if (error.name === 'MulterError') {
        const message = error.code === 'LIMIT_FILE_SIZE'
            ? 'La imagen no puede superar los 2 MB'
            : 'No se pudo procesar la imagen enviada';

        return res.status(400).json({ ok: false, message });
    }

    // JSON mal formado en el cuerpo de la petición
    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            ok: false,
            message: 'El cuerpo de la solicitud no es un JSON válido'
        });
    }

    console.error(error);

    res.status(500).json({
        ok: false,
        message: 'Error interno del servidor'
    });
}

module.exports = errorHandler;