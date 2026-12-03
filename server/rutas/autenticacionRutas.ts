import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { ID_TIENDA_PRINCIPAL } from '../../compartido/constantes.js';
import { CLAVE_ADMIN, SECRETO_JWT, USUARIO_ADMIN } from '../configuracion/entorno.js';
import { crearLimitadorPeticiones } from '../middlewares/limitePeticiones.js';

export const autenticacionRutas = Router();

const limitadorLogin = crearLimitadorPeticiones({
  ventanaMs: 15 * 60 * 1000,
  maximo: 15,
  mensaje: 'Demasiados intentos de acceso. Espera unos minutos e intenta nuevamente.',
});

autenticacionRutas.post('/admin/login', limitadorLogin, (req, res) => {
  const { username, password } = (req.body || {}) as { username?: string; password?: string };
  const usuarioValido = !username || username.trim().toLowerCase() === USUARIO_ADMIN.toLowerCase();

  if (!usuarioValido || !password || password !== CLAVE_ADMIN) {
    res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
    return;
  }

  const token = jwt.sign(
    { role: 'ADMIN', username: USUARIO_ADMIN, storeId: ID_TIENDA_PRINCIPAL },
    SECRETO_JWT,
    { expiresIn: '8h' }
  );

  res.json({
    token,
    role: 'ADMIN',
    username: USUARIO_ADMIN,
    storeId: ID_TIENDA_PRINCIPAL,
    mensaje: 'Sesión iniciada correctamente.',
  });
});
