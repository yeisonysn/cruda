import { Router } from 'express';
import { ID_TIENDA_PRINCIPAL } from '../../compartido/constantes.js';

export const saludRutas = Router();

saludRutas.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'cruda-api',
    storeId: ID_TIENDA_PRINCIPAL,
    timestamp: new Date().toISOString(),
  });
});
