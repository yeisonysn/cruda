import { TELEFONO_WHATSAPP } from '../../compartido/constantes.js';

export function escaparHtml(valor: unknown): string {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatearCop(monto: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(monto || 0);
}

export function envolverPlantillaCruda(
  titulo: string,
  etiqueta: string,
  cuerpoHtml: string,
  correoRemitente: string
): string {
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
        ${escaparHtml(etiqueta)}
      </div>
    </div>
    <div style="padding:28px;">
      <h1 style="margin:0 0 16px 0;font-size:22px;font-weight:500;color:#111313;">
        ${escaparHtml(titulo)}
      </h1>
      ${cuerpoHtml}
    </div>
    <div style="padding:18px 28px;background-color:#FAF8F5;border-top:1px solid #EAE5DC;font-size:11px;color:#5C5C57;line-height:1.6;">
      <strong>CRUDA</strong> · Concreto como Expresión de Diseño · Bogotá, Colombia<br />
      WhatsApp: <a href="https://wa.me/${TELEFONO_WHATSAPP}" style="color:#111313;">+57 304 389 5930</a> ·
      Correo: <a href="mailto:${escaparHtml(correoRemitente)}" style="color:#111313;">${escaparHtml(correoRemitente)}</a>
    </div>
  </div>
</body>
</html>`;
}

export function formatearMarkdownEnLinea(texto: string): string {
  return escaparHtml(texto)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code style="background:#FAF8F5;padding:1px 5px;border:1px solid #EAE5DC;font-size:12px;">$1</code>');
}

export function markdownSimpleAHtml(markdown: string): string {
  const lineas = markdown.replace(/\r\n/g, '\n').split('\n');
  const partes: string[] = [];
  let enLista = false;

  const cerrarLista = () => {
    if (enLista) {
      partes.push('</ul>');
      enLista = false;
    }
  };

  for (const lineaCruda of lineas) {
    const linea = lineaCruda.trim();
    if (!linea) {
      cerrarLista();
      continue;
    }
    if (linea.startsWith('### ')) {
      cerrarLista();
      partes.push(
        `<h3 style="margin:18px 0 8px 0;font-size:15px;font-weight:700;color:#111313;">${formatearMarkdownEnLinea(linea.slice(4))}</h3>`
      );
    } else if (linea.startsWith('## ')) {
      cerrarLista();
      partes.push(
        `<h2 style="margin:22px 0 10px 0;font-size:17px;font-weight:700;color:#111313;border-bottom:1px solid #EAE5DC;padding-bottom:6px;">${formatearMarkdownEnLinea(linea.slice(3))}</h2>`
      );
    } else if (linea.startsWith('# ')) {
      cerrarLista();
      partes.push(
        `<h2 style="margin:20px 0 10px 0;font-size:19px;font-weight:700;color:#111313;">${formatearMarkdownEnLinea(linea.slice(2))}</h2>`
      );
    } else if (linea === '---' || linea === '***') {
      cerrarLista();
      partes.push('<hr style="border:none;border-top:1px solid #EAE5DC;margin:18px 0;" />');
    } else if (/^[-*]\s+/.test(linea)) {
      if (!enLista) {
        partes.push('<ul style="margin:8px 0 14px 0;padding-left:20px;color:#191B1B;font-size:13.5px;line-height:1.65;">');
        enLista = true;
      }
      partes.push(`<li style="margin-bottom:6px;">${formatearMarkdownEnLinea(linea.replace(/^[-*]\s+/, ''))}</li>`);
    } else {
      cerrarLista();
      partes.push(
        `<p style="margin:0 0 12px 0;font-size:13.5px;line-height:1.65;color:#333535;">${formatearMarkdownEnLinea(linea)}</p>`
      );
    }
  }

  cerrarLista();
  return partes.join('\n');
}
