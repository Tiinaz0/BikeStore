const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Cada función devuelve el mensaje de error, o '' si el dato es válido.
// Son las mismas reglas que valida el servidor (así el usuario se entera antes de enviar).

export function errorNombre(nombre) {
  const valor = nombre.trim();

  if (!valor) return 'El nombre es obligatorio';
  if (valor.length < 2 || valor.length > 100) return 'El nombre debe tener entre 2 y 100 caracteres';

  return '';
}

export function errorEmail(email) {
  const valor = email.trim();

  if (!valor) return 'El correo es obligatorio';
  if (valor.length > 150 || !EMAIL_REGEX.test(valor)) return 'El correo no tiene un formato válido';

  return '';
}

export function errorPassword(password) {
  if (password.length < 8) return 'La contraseña debe tener al menos 8 caracteres';
  if (new TextEncoder().encode(password).length > 72) return 'La contraseña no puede superar los 72 caracteres';
  if (!/\p{L}/u.test(password) || !/\d/.test(password)) return 'La contraseña debe incluir letras y números';

  return '';
}

export function errorConfirmacion(password, confirmacion) {
  return password === confirmacion ? '' : 'Las contraseñas no coinciden';
}

// ----- Envío y pago (pedidos) -----

export function errorDireccion(direccion) {
  const valor = direccion.trim();

  if (!valor) return 'La dirección de envío es obligatoria';
  if (valor.length < 5 || valor.length > 255) return 'La dirección debe tener entre 5 y 255 caracteres';

  return '';
}

export function errorCiudad(ciudad) {
  const valor = ciudad.trim();

  if (!valor) return 'La ciudad es obligatoria';
  if (valor.length < 2 || valor.length > 100) return 'La ciudad debe tener entre 2 y 100 caracteres';

  return '';
}

// El teléfono es opcional; si se escribe, debe parecer un teléfono
export function errorTelefono(telefono) {
  const valor = telefono.trim();

  if (!valor) return '';

  const digitos = valor.replace(/\D/g, '');
  if (!/^[0-9+\-\s()]{7,20}$/.test(valor) || digitos.length < 7) return 'El teléfono no es válido';

  return '';
}

export function errorTitular(titular) {
  const valor = titular.trim();

  if (valor.length < 3 || valor.length > 120 || !/^\p{L}[\p{L}\s.'-]*$/u.test(valor)) {
    return 'Escribe el nombre del titular de la tarjeta';
  }

  return '';
}

// Algoritmo de Luhn: comprueba que el número de tarjeta está bien escrito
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

export function errorTarjeta(numero) {
  const limpio = numero.replace(/[\s-]/g, '');

  if (!/^\d{13,19}$/.test(limpio) || !cumpleLuhn(limpio)) return 'El número de tarjeta no es válido';

  return '';
}

export function errorVencimiento(vencimiento) {
  const coincidencia = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(vencimiento.trim());

  if (!coincidencia) return 'La fecha de vencimiento debe tener el formato MM/AA';

  const mes = Number(coincidencia[1]);
  const anio = 2000 + Number(coincidencia[2]);
  const hoy = new Date();

  if (anio < hoy.getFullYear() || (anio === hoy.getFullYear() && mes < hoy.getMonth() + 1)) {
    return 'La tarjeta está vencida';
  }

  return '';
}

export function errorCvv(cvv) {
  return /^\d{3,4}$/.test(cvv) ? '' : 'El código de seguridad debe tener 3 o 4 números';
}