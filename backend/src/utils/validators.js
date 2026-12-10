const AppError = require('./AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// El correo se guarda siempre sin espacios y en minúsculas
function normalizarEmail(email) {
    return String(email ?? '').trim().toLowerCase();
}

function validarEmail(email) {
    const valor = normalizarEmail(email);

    if (!valor) throw new AppError('El correo es obligatorio', 400);

    if (valor.length > 150 || !EMAIL_REGEX.test(valor)) {
        throw new AppError('El correo no tiene un formato válido', 400);
    }

    return valor;
}

function validarNombre(nombre) {
    const valor = String(nombre ?? '').trim();

    if (!valor) throw new AppError('El nombre es obligatorio', 400);

    if (valor.length < 2 || valor.length > 100) {
        throw new AppError('El nombre debe tener entre 2 y 100 caracteres', 400);
    }

    return valor;
}

// La contraseña no se recorta: los espacios también cuentan
function validarPassword(password) {
    const valor = String(password ?? '');

    if (valor.length < 8) {
        throw new AppError('La contraseña debe tener al menos 8 caracteres', 400);
    }

    // bcrypt solo toma en cuenta los primeros 72 bytes
    if (Buffer.byteLength(valor, 'utf8') > 72) {
        throw new AppError('La contraseña no puede superar los 72 caracteres', 400);
    }

    if (!/\p{L}/u.test(valor) || !/\d/.test(valor)) {
        throw new AppError('La contraseña debe incluir letras y números', 400);
    }

    return valor;
}

// ----- Datos de envío y de pago (pedidos) -----

function validarDireccion(direccion) {
    const valor = String(direccion ?? '').trim();

    if (!valor) throw new AppError('La dirección de envío es obligatoria', 400);

    if (valor.length < 5 || valor.length > 255) {
        throw new AppError('La dirección debe tener entre 5 y 255 caracteres', 400);
    }

    return valor;
}

function validarCiudad(ciudad) {
    const valor = String(ciudad ?? '').trim();

    if (!valor) throw new AppError('La ciudad es obligatoria', 400);

    if (valor.length < 2 || valor.length > 100) {
        throw new AppError('La ciudad debe tener entre 2 y 100 caracteres', 400);
    }

    return valor;
}

// El teléfono es opcional; si se escribe, debe parecer un teléfono
function validarTelefono(telefono) {
    const valor = String(telefono ?? '').trim();

    if (!valor) return null;

    const digitos = valor.replace(/\D/g, '');

    if (!/^[0-9+\-\s()]{7,20}$/.test(valor) || digitos.length < 7) {
        throw new AppError('El teléfono no es válido', 400);
    }

    return valor;
}

// Algoritmo de Luhn: así se comprueba que un número de tarjeta está bien escrito
function cumpleLuhn(numero) {
    let suma = 0;
    let doble = false;

    for (let i = numero.length - 1; i >= 0; i--) {
        let digito = Number(numero[i]);

        if (doble) {
            digito *= 2;
            if (digito > 9) digito -= 9;
        }

        suma += digito;
        doble = !doble;
    }

    return suma % 10 === 0;
}

// Valida los datos de la tarjeta del pago SIMULADO.
// Solo devuelve lo que se puede guardar: nunca el número completo ni el código de seguridad.
function validarPago(pago) {
    if (!pago || typeof pago !== 'object') {
        throw new AppError('Faltan los datos de pago', 400);
    }

    const titular = String(pago.titular ?? '').trim();
    if (titular.length < 3 || titular.length > 120 || !/^\p{L}[\p{L}\s.'-]*$/u.test(titular)) {
        throw new AppError('Escribe el nombre del titular de la tarjeta', 400);
    }

    const numero = String(pago.numero_tarjeta ?? '').replace(/[\s-]/g, '');
    if (!/^\d{13,19}$/.test(numero) || !cumpleLuhn(numero)) {
        throw new AppError('El número de tarjeta no es válido', 400);
    }

    const vencimiento = String(pago.vencimiento ?? '').trim();
    const coincidencia = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(vencimiento);
    if (!coincidencia) {
        throw new AppError('La fecha de vencimiento debe tener el formato MM/AA', 400);
    }

    const mes = Number(coincidencia[1]);
    const anio = 2000 + Number(coincidencia[2]);
    const hoy = new Date();
    if (anio < hoy.getFullYear() || (anio === hoy.getFullYear() && mes < hoy.getMonth() + 1)) {
        throw new AppError('La tarjeta está vencida', 400);
    }

    if (!/^\d{3,4}$/.test(String(pago.cvv ?? ''))) {
        throw new AppError('El código de seguridad debe tener 3 o 4 números', 400);
    }

    return { titular, ultimos4: numero.slice(-4) };
}

module.exports = {
    normalizarEmail,
    validarEmail,
    validarNombre,
    validarPassword,
    validarDireccion,
    validarCiudad,
    validarTelefono,
    validarPago
};