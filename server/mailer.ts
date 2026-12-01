import nodemailer, { type Transporter } from 'nodemailer';

const GMAIL_USER = process.env.GMAIL_USER || process.env.CRUDA_CONTACT_EMAIL || 'crudacrd@gmail.com';
const GMAIL_APP_PASSWORD = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
const CRUDA_WHATSAPP = '573043895930';
export const DEFAULT_AI_REPORT_RECIPIENTS = (
  process.env.CRUDA_REPORT_RECIPIENTS || 'yeisonysn@gmail.com,jesusestenu@gmail.com'
)
  .split(',')
  .map((e) => e.trim())
  .filter(Boolean);

export const isMailerConfigured = (): boolean => Boolean(GMAIL_USER && GMAIL_APP_PASSWORD);

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!isMailerConfigured()) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: {
        user: GMAIL_USER,
        pass: GMAIL_APP_PASSWORD,
      },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });
  }
  return cachedTransporter;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCOP(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function wrapCrudaEmail(title: string, badge: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:24px;background-color:#F4F1EC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#191B1B;">
  <div style="max-width:600px;margin:0 auto;background-color:#FDFCFA;border:1px solid #EAE5DC;">
    <div style="background-color:#111313;padding:24px 28px;border-bottom:2px solid #B6A17E;">
      <div style="font-size:18px;letter-spacing:0.3em;color:#FDFCFA;font-weight:700;">CRUDA</div>
      <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#B6A17E;margin-top:6px;">
        ${escapeHtml(badge)}
      </div>
    </div>
    <div style="padding:28px;">
      <h1 style="margin:0 0 16px 0;font-size:22px;font-weight:500;color:#111313;">
        ${escapeHtml(title)}
      </h1>
      ${bodyHtml}
    </div>
    <div style="padding:18px 28px;background-color:#FAF8F5;border-top:1px solid #EAE5DC;font-size:11px;color:#5C5C57;line-height:1.6;">
      <strong>CRUDA</strong> · Concreto como Expresión de Diseño · Bogotá, Colombia<br />
      WhatsApp: <a href="https://wa.me/${CRUDA_WHATSAPP}" style="color:#111313;">+57 304 389 5930</a> ·
      Correo: <a href="mailto:${escapeHtml(GMAIL_USER)}" style="color:#111313;">${escapeHtml(GMAIL_USER)}</a>
    </div>
  </div>
</body>
</html>`;
}

export interface ContactEmailPayload {
  id: string;
  name: string;
  email: string;
  phone: string;
  projectType: string;
  city: string;
  message: string;
  createdAt: string;
}

export async function sendContactEmails(entry: ContactEmailPayload): Promise<{ sent: boolean; reason?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, reason: 'GMAIL_APP_PASSWORD no configurada' };
  }

  const digitsPhone = entry.phone.replace(/\D/g, '');
  const waPhone = digitsPhone.startsWith('57') ? digitsPhone : digitsPhone ? `57${digitsPhone}` : '';
  const waLink = waPhone
    ? `https://wa.me/${waPhone}?text=${encodeURIComponent(`Hola ${entry.name}, te escribimos desde CRUDA respecto a tu consulta.`)}`
    : '';

  const adminHtml = wrapCrudaEmail(
    `Nueva consulta de ${entry.name}`,
    'Nuevo Lead · Formulario Web',
    `
      <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;color:#5C5C57;">
        Se recibió un nuevo mensaje desde la página web de CRUDA.
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <tr><td style="padding:8px 0;border-bottom:1px solid #EAE5DC;color:#8C8C87;width:130px;">Nombre</td><td style="padding:8px 0;border-bottom:1px solid #EAE5DC;font-weight:600;">${escapeHtml(entry.name)}</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #EAE5DC;color:#8C8C87;">WhatsApp / Tel</td><td style="padding:8px 0;border-bottom:1px solid #EAE5DC;">${escapeHtml(entry.phone || 'No indicado')}</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #EAE5DC;color:#8C8C87;">Correo</td><td style="padding:8px 0;border-bottom:1px solid #EAE5DC;">${escapeHtml(entry.email || 'No indicado')}</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #EAE5DC;color:#8C8C87;">Ciudad</td><td style="padding:8px 0;border-bottom:1px solid #EAE5DC;">${escapeHtml(entry.city)}</td></tr>
        <tr><td style="padding:8px 0;border-bottom:1px solid #EAE5DC;color:#8C8C87;">Proyecto</td><td style="padding:8px 0;border-bottom:1px solid #EAE5DC;">${escapeHtml(entry.projectType)}</td></tr>
      </table>
      <div style="background-color:#FAF8F5;border-left:3px solid #B6A17E;padding:14px 16px;font-size:13px;line-height:1.6;margin-bottom:20px;white-space:pre-wrap;">${escapeHtml(entry.message)}</div>
      ${
        waLink
          ? `<a href="${waLink}" style="display:inline-block;padding:12px 20px;background-color:#25D366;color:#111313;text-decoration:none;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">Responder por WhatsApp</a>`
          : ''
      }
    `
  );

  const tasks: Promise<unknown>[] = [
    transporter.sendMail({
      from: `"CRUDA Web" <${GMAIL_USER}>`,
      to: GMAIL_USER,
      cc: DEFAULT_AI_REPORT_RECIPIENTS,
      replyTo: entry.email || undefined,
      subject: `[CRUDA Lead] Nueva consulta de ${entry.name}`,
      html: adminHtml,
    }),
  ];

  if (entry.email && entry.email.includes('@')) {
    const clientHtml = wrapCrudaEmail(
      `Hola ${entry.name}, recibimos tu mensaje`,
      'Confirmación de Consulta',
      `
        <p style="font-size:14px;line-height:1.6;margin:0 0 16px 0;color:#5C5C57;">
          Gracias por escribirnos a <strong>CRUDA</strong>. Nuestro equipo revisará tu solicitud y te responderá muy pronto.
        </p>
        <div style="background-color:#FAF8F5;border:1px solid #EAE5DC;padding:14px 16px;font-size:13px;line-height:1.6;margin-bottom:20px;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#8C7A5E;margin-bottom:6px;">Tu mensaje</div>
          <div style="white-space:pre-wrap;">${escapeHtml(entry.message)}</div>
        </div>
        <p style="font-size:13px;line-height:1.6;margin:0;color:#5C5C57;">
          Si prefieres atención inmediata, escríbenos por WhatsApp al <strong>+57 304 389 5930</strong>.
        </p>
      `
    );

    tasks.push(
      transporter.sendMail({
        from: `"CRUDA" <${GMAIL_USER}>`,
        to: entry.email,
        subject: 'Recibimos tu consulta — CRUDA',
        html: clientHtml,
      })
    );
  }

  try {
    await Promise.allSettled(tasks);
    return { sent: true };
  } catch (err: any) {
    console.error('[CRUDA Mailer] Error en sendContactEmails:', err?.message || err);
    return { sent: false, reason: err?.message || 'Error SMTP' };
  }
}

export interface OrderEmailItem {
  name: string;
  size: string;
  finish: string;
  quantity: number;
  unitPrice: number;
  lineTotal?: number;
}

export interface OrderEmailPayload {
  orderNumber: string;
  status: string;
  subtotal: number;
  shippingCost: number;
  total: number;
  shippingMethod: string;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    city: string;
    address: string;
  };
  items: OrderEmailItem[];
}

const STATUS_LABELS: Record<string, { label: string; desc: string }> = {
  PENDING_PAYMENT: { label: 'Pendiente de pago', desc: 'Tu orden quedó registrada y está pendiente de confirmación de pago.' },
  PAID: { label: 'Pago confirmado', desc: 'Confirmamos tu pago. Tu pieza entra a programación de taller.' },
  IN_PRODUCTION: { label: 'En fabricación y curado', desc: 'Estamos fundiendo y curando tus materas en concreto UHPC.' },
  READY: { label: 'Listas para despacho', desc: 'Tus piezas pasaron control de calidad y se están empacando en huacal.' },
  SHIPPED: { label: 'Enviado', desc: 'Tu pedido ya va en camino. Te compartiremos cualquier novedad por WhatsApp.' },
  DELIVERED: { label: 'Entregado', desc: '¡Tu pedido fue entregado! Gracias por elegir diseño en concreto CRUDA.' },
  CANCELLED: { label: 'Cancelado', desc: 'Esta orden fue cancelada. Si tienes dudas contáctanos por WhatsApp.' },
  REFUNDED: { label: 'Reembolsado', desc: 'Se procesó el reembolso correspondiente a esta orden.' },
};

export async function sendOrderCreatedEmails(order: OrderEmailPayload): Promise<{ sent: boolean; reason?: string }> {
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, reason: 'GMAIL_APP_PASSWORD no configurada' };
  }

  const itemsRows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #EAE5DC;">
          <strong>${escapeHtml(item.name)}</strong><br />
          <span style="font-size:11px;color:#8C8C87;">Talla ${escapeHtml(item.size)} · ${escapeHtml(item.finish)} × ${item.quantity}</span>
        </td>
        <td style="padding:8px 0;border-bottom:1px solid #EAE5DC;text-align:right;font-family:monospace;">
          ${escapeHtml(formatCOP(item.lineTotal ?? item.unitPrice * item.quantity))}
        </td>
      </tr>`
    )
    .join('');

  const summaryTable = `
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin:16px 0;">
      ${itemsRows}
      <tr>
        <td style="padding:8px 0;color:#5C5C57;">Envío (${escapeHtml(order.shippingMethod)})</td>
        <td style="padding:8px 0;text-align:right;font-family:monospace;">${escapeHtml(formatCOP(order.shippingCost))}</td>
      </tr>
      <tr>
        <td style="padding:10px 0;font-weight:700;font-size:15px;border-top:2px solid #111313;">Total (IVA incl.)</td>
        <td style="padding:10px 0;text-align:right;font-weight:700;font-size:15px;font-family:monospace;border-top:2px solid #111313;">${escapeHtml(formatCOP(order.total))}</td>
      </tr>
    </table>`;

  const statusInfo = STATUS_LABELS[order.status] || { label: order.status, desc: '' };

  const clientHtml = wrapCrudaEmail(
    `Confirmación de pedido ${order.orderNumber}`,
    `Orden ${order.orderNumber} · ${statusInfo.label}`,
    `
      <p style="font-size:14px;line-height:1.6;margin:0 0 12px 0;color:#5C5C57;">
        Hola <strong>${escapeHtml(order.customer.fullName)}</strong>, ${escapeHtml(statusInfo.desc)}
      </p>
      ${summaryTable}
      <div style="background-color:#FAF8F5;border:1px solid #EAE5DC;padding:12px 14px;font-size:12px;color:#5C5C57;">
        <strong>Dirección de entrega:</strong> ${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.city)}
      </div>
    `
  );

  const adminHtml = wrapCrudaEmail(
    `Nuevo pedido ${order.orderNumber} (${formatCOP(order.total)})`,
    `Nueva Orden · ${statusInfo.label}`,
    `
      <p style="font-size:13px;color:#5C5C57;margin:0 0 12px 0;">
        <strong>Cliente:</strong> ${escapeHtml(order.customer.fullName)}<br />
        <strong>WhatsApp:</strong> ${escapeHtml(order.customer.phone)}<br />
        <strong>Correo:</strong> ${escapeHtml(order.customer.email)}<br />
        <strong>Dirección:</strong> ${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.city)}
      </p>
      ${summaryTable}
    `
  );

  const tasks: Promise<unknown>[] = [
    transporter.sendMail({
      from: `"CRUDA Pedidos" <${GMAIL_USER}>`,
      to: GMAIL_USER,
      cc: DEFAULT_AI_REPORT_RECIPIENTS,
      replyTo: order.customer.email || undefined,
      subject: `[CRUDA Pedido] ${order.orderNumber} · ${formatCOP(order.total)}`,
      html: adminHtml,
    }),
  ];

  if (order.customer.email && order.customer.email.includes('@')) {
    tasks.push(
      transporter.sendMail({
        from: `"CRUDA" <${GMAIL_USER}>`,
        to: order.customer.email,
        subject: `Confirmación de pedido ${order.orderNumber} — CRUDA`,
        html: clientHtml,
      })
    );
  }

  try {
    await Promise.allSettled(tasks);
    return { sent: true };
  } catch (err: any) {
    console.error('[CRUDA Mailer] Error en sendOrderCreatedEmails:', err?.message || err);
    return { sent: false, reason: err?.message || 'Error SMTP' };
  }
}

export async function sendOrderStatusEmail(
  order: OrderEmailPayload,
  note?: string
): Promise<{ sent: boolean; reason?: string }> {
  const transporter = getTransporter();
  if (!transporter || !order.customer.email || !order.customer.email.includes('@')) {
    return { sent: false, reason: 'Mailer no configurado o cliente sin correo' };
  }

  const statusInfo = STATUS_LABELS[order.status] || { label: order.status, desc: 'Tu pedido ha sido actualizado.' };
  const html = wrapCrudaEmail(
    `Tu pedido ${order.orderNumber}: ${statusInfo.label}`,
    'Actualización de Pedido',
    `
      <p style="font-size:14px;line-height:1.6;margin:0 0 14px 0;color:#5C5C57;">
        Hola <strong>${escapeHtml(order.customer.fullName)}</strong>, ${escapeHtml(statusInfo.desc)}
      </p>
      ${
        note
          ? `<div style="background-color:#FAF8F5;border-left:3px solid #B6A17E;padding:12px 14px;font-size:13px;color:#191B1B;margin-bottom:16px;">${escapeHtml(note)}</div>`
          : ''
      }
      <p style="font-size:13px;color:#5C5C57;margin:0;">
        Puedes rastrear tu orden en cualquier momento en nuestra web con el código <strong>${escapeHtml(order.orderNumber)}</strong>.
      </p>
    `
  );

  try {
    await transporter.sendMail({
      from: `"CRUDA" <${GMAIL_USER}>`,
      to: order.customer.email,
      subject: `Actualización pedido ${order.orderNumber}: ${statusInfo.label} — CRUDA`,
      html,
    });
    return { sent: true };
  } catch (err: any) {
    console.error('[CRUDA Mailer] Error en sendOrderStatusEmail:', err?.message || err);
    return { sent: false, reason: err?.message || 'Error SMTP' };
  }
}

function formatInlineMarkdown(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code style="background:#FAF8F5;padding:1px 5px;border:1px solid #EAE5DC;font-size:12px;">$1</code>');
}

function simpleMarkdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      htmlParts.push('</ul>');
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }
    if (line.startsWith('### ')) {
      closeList();
      htmlParts.push(
        `<h3 style="margin:18px 0 8px 0;font-size:15px;font-weight:700;color:#111313;">${formatInlineMarkdown(line.slice(4))}</h3>`
      );
    } else if (line.startsWith('## ')) {
      closeList();
      htmlParts.push(
        `<h2 style="margin:22px 0 10px 0;font-size:17px;font-weight:700;color:#111313;border-bottom:1px solid #EAE5DC;padding-bottom:6px;">${formatInlineMarkdown(line.slice(3))}</h2>`
      );
    } else if (line.startsWith('# ')) {
      closeList();
      htmlParts.push(
        `<h2 style="margin:20px 0 10px 0;font-size:19px;font-weight:700;color:#111313;">${formatInlineMarkdown(line.slice(2))}</h2>`
      );
    } else if (line === '---' || line === '***') {
      closeList();
      htmlParts.push('<hr style="border:none;border-top:1px solid #EAE5DC;margin:18px 0;" />');
    } else if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        htmlParts.push('<ul style="margin:8px 0 14px 0;padding-left:20px;color:#191B1B;font-size:13.5px;line-height:1.65;">');
        inList = true;
      }
      htmlParts.push(`<li style="margin-bottom:6px;">${formatInlineMarkdown(line.replace(/^[-*]\s+/, ''))}</li>`);
    } else {
      closeList();
      htmlParts.push(
        `<p style="margin:0 0 12px 0;font-size:13.5px;line-height:1.65;color:#333535;">${formatInlineMarkdown(line)}</p>`
      );
    }
  }
  closeList();
  return htmlParts.join('\n');
}

export interface AiReportEmailPayload {
  title: string;
  markdownBody: string;
  summary?: string;
  agentName?: string;
  category?: string;
  recipients?: string[];
}

export async function sendAiReportEmail(
  payload: AiReportEmailPayload
): Promise<{ sent: boolean; recipients: string[]; error?: string }> {
  const recipients =
    payload.recipients && payload.recipients.length > 0 ? payload.recipients : DEFAULT_AI_REPORT_RECIPIENTS;
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, recipients, error: 'Falta configurar GMAIL_APP_PASSWORD en variables de entorno.' };
  }

  const agentLabel = payload.agentName || 'Agente IA CRUDA';
  const categoryLabel = payload.category || 'Informe Estratégico IA';
  const dateStr = new Intl.DateTimeFormat('es-CO', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'America/Bogota',
  }).format(new Date());

  const summaryBlock = payload.summary
    ? `<div style="background-color:#FAF8F5;border-left:3px solid #B6A17E;padding:14px 16px;margin:0 0 20px 0;font-size:13.5px;line-height:1.6;color:#191B1B;">
         <div style="font-size:10px;text-transform:uppercase;letter-spacing:0.12em;color:#8C7A5E;margin-bottom:6px;font-weight:700;">Resumen Ejecutivo</div>
         ${formatInlineMarkdown(payload.summary)}
       </div>`
    : '';

  const bodyHtml = `
    <div style="font-size:11px;color:#8C8C87;margin-bottom:16px;font-family:monospace;">
      Generado por: <strong style="color:#111313;">${escapeHtml(agentLabel)}</strong> · ${escapeHtml(dateStr)} (Colombia)
    </div>
    ${summaryBlock}
    ${simpleMarkdownToHtml(payload.markdownBody)}
  `;

  try {
    await transporter.sendMail({
      from: `"CRUDA IA · ${agentLabel}" <${GMAIL_USER}>`,
      to: recipients.join(', '),
      subject: `[CRUDA IA] ${payload.title}`,
      text: `${payload.title}\n\n${payload.summary ? `Resumen: ${payload.summary}\n\n` : ''}${payload.markdownBody}`,
      html: wrapCrudaEmail(payload.title, categoryLabel, bodyHtml),
    });
    return { sent: true, recipients };
  } catch (err: any) {
    console.error('[CRUDA Mailer] Error en sendAiReportEmail:', err?.message || err);
    return { sent: false, recipients, error: err?.message || 'Error enviando informe IA' };
  }
}

export async function sendTestEmail(to?: string): Promise<{ sent: boolean; to: string; error?: string }> {
  const target = to || GMAIL_USER;
  const transporter = getTransporter();
  if (!transporter) {
    return { sent: false, to: target, error: 'Falta configurar GMAIL_APP_PASSWORD en variables de entorno.' };
  }

  try {
    await transporter.sendMail({
      from: `"CRUDA" <${GMAIL_USER}>`,
      to: target,
      subject: 'Conexión de correo CRUDA verificada',
      html: wrapCrudaEmail(
        'Correo conectado correctamente',
        'Prueba de Conexión SMTP · Gmail',
        `<p style="font-size:14px;line-height:1.6;color:#5C5C57;">La cuenta <strong>${escapeHtml(GMAIL_USER)}</strong> está conectada y lista para enviar alertas de leads, confirmaciones de pedidos y actualizaciones de estado desde la web de CRUDA.</p>`
      ),
    });
    return { sent: true, to: target };
  } catch (err: any) {
    return { sent: false, to: target, error: err?.message || 'Error enviando correo de prueba' };
  }
}
