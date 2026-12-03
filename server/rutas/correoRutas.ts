import { Router } from 'express';
import { verificarToken } from '../middlewares/autenticacion.js';
import {
  enviarCorreoInformeIa,
  enviarCorreoPrueba,
  estaCorreoConfigurado,
} from '../servicios/correoServicio.js';

export const correoRutas = Router();

correoRutas.post('/admin/email/test', verificarToken, async (req, res) => {
  const { to } = (req.body || {}) as { to?: string };
  const resultado = await enviarCorreoPrueba(to);
  if (!resultado.sent) {
    res.status(503).json({
      ok: false,
      configured: estaCorreoConfigurado(),
      error: resultado.error,
    });
    return;
  }

  res.json({ ok: true, to: resultado.to, mensaje: `Correo de prueba enviado a ${resultado.to}.` });
});

correoRutas.post('/ai-reports/send', verificarToken, async (req, res) => {
  const { title, markdownBody, summary, agentName, category, recipients } = (req.body || {}) as {
    title?: string;
    markdownBody?: string;
    summary?: string;
    agentName?: string;
    category?: string;
    recipients?: string[];
  };

  if (!title?.trim() || !markdownBody?.trim()) {
    res.status(400).json({ error: 'Los campos title y markdownBody son obligatorios.' });
    return;
  }

  const resultado = await enviarCorreoInformeIa({
    title: title.trim(),
    markdownBody: markdownBody.trim(),
    summary: summary?.trim(),
    agentName: agentName?.trim(),
    category: category?.trim(),
    recipients: Array.isArray(recipients) ? recipients : undefined,
  });

  if (!resultado.sent) {
    res.status(503).json({ ok: false, recipients: resultado.recipients, error: resultado.error });
    return;
  }

  res.json({
    ok: true,
    recipients: resultado.recipients,
    mensaje: `Informe "${title.trim()}" enviado a ${resultado.recipients.join(', ')}.`,
  });
});
