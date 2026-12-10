const fs = require('fs/promises');
const path = require('path');

// Borra un archivo de una carpeta. Si no existe, no pasa nada.
async function borrarArchivo(carpeta, nombreArchivo) {
    if (!nombreArchivo) return;

    try {
        await fs.unlink(path.join(carpeta, nombreArchivo));
    } catch {
        // Si el archivo ya no existe en disco no es un error para el usuario.
    }
}

module.exports = { borrarArchivo };