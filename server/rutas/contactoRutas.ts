import { Router } from 'express';
import { ID_TIENDA_PRINCIPAL } from '../../compartido/constantes.js';
import { CORREO_OFICIAL } from '../configuracion/entorno.js';
import { guardarContactos, leerContactos } from '../datos/almacenJson.js';
import { crearLimitadorPeticiones } from '../middlewares/limitePeticiones.js';
import { enviarCorreosContacto } from '../servicios/correoServicio.js';
import type { RegistroContacto } from '../tipos/modelos.js';

export const contactoRutas = Router();

const limitadorContacto = crearLimitadorPeticiones({
  ventanaMs: 10 * 60 * 1000,
  maximo: 15,
  mensaje: 'Has enviado demasiadas consultas en poco tiempo. Intenta nuevamente en unos minutos.',
});

contactoRutas.post('/contact', limitadorContacto, async (req, res) => {
  const { name, email, phone, projectType, city, message, acceptedPrivacy } = (req.body || {}) as Record<
    string,
    unknown
  >;

  if (!name || (!email && !phone) || !message) {
    res.status(400).json({ error: 'Nombre, teléfono o correo y mensaje son obligatorios.' });
    return;
  }

  const contactos = leerContactos();
  const entrada: RegistroContacto = {
    id: `msg_${Date.now()}`,
    storeId: ID_TIENDA_PRINCIPAL,
    recipientEmail: CORREO_OFICIAL,
    name: String(name).trim(),
    email: String(email || '').trim(),
    phone: String(phone || '').trim(),
    projectType: String(projectType || 'Residencial / Interiorismo'),
    city: String(city || 'Bogotá'),
    message: String(message).trim(),
    acceptedPrivacy: acceptedPrivacy !== undefined ? Boolean(acceptedPrivacy) : true,
    createdAt: new Date().toISOString(),
  };

  contactos.unshift(entrada);
  guardarContactos(contactos);

  const resultadoCorreo = await enviarCorreosContacto(entrada);
  res.status(201).json({
    mensaje: `Solicitud recibida. Nuestro equipo te contactará pronto desde ${CORREO_OFICIAL}.`,
    entry: entrada,
    emailNotified: resultadoCorreo.sent,
  });
});
