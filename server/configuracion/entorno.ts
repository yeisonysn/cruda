import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { CORREO_CONTACTO } from '../../compartido/constantes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RAIZ_SERVIDOR = path.resolve(__dirname, '..');

export const ES_VERCEL = Boolean(process.env.VERCEL);
export const PUERTO = Number(process.env.PORT) || 4000;

export const USUARIO_ADMIN = process.env.ADMIN_USER || 'admin';
export const CLAVE_ADMIN = process.env.ADMIN_PASSWORD || '1234';
export const SECRETO_JWT = process.env.JWT_SECRET || 'cruda_secret_change_me';

export const DIRECTORIO_UPLOADS_ESTATICO = path.join(RAIZ_SERVIDOR, 'uploads');
export const DIRECTORIO_DATOS_ESTATICO = path.join(RAIZ_SERVIDOR, 'data');
export const DIRECTORIO_UPLOADS = ES_VERCEL ? '/tmp/cruda-uploads' : DIRECTORIO_UPLOADS_ESTATICO;
export const DIRECTORIO_DATOS = ES_VERCEL ? '/tmp/cruda-data' : DIRECTORIO_DATOS_ESTATICO;

export const ARCHIVO_MATERAS = path.join(DIRECTORIO_DATOS, 'materas.json');
export const ARCHIVO_PEDIDOS = path.join(DIRECTORIO_DATOS, 'orders.json');
export const ARCHIVO_CONTACTOS = path.join(DIRECTORIO_DATOS, 'contacts.json');

export const CORREO_OFICIAL = process.env.GMAIL_USER || process.env.CRUDA_CONTACT_EMAIL || CORREO_CONTACTO;

export const URL_WEBHOOK_CHAT_N8N =
  process.env.N8N_CHAT_WEBHOOK_URL ||
  process.env.N8N_WEBHOOK_URL ||
  (ES_VERCEL ? '' : 'http://127.0.0.1:5678/webhook/cruda-agente-ventas/chat');

export const ORIGENES_PERMITIDOS = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function asegurarArchivoSemilla(archivoDestino: string, nombreSemilla: string): void {
  try {
    if (!fs.existsSync(archivoDestino)) {
      const rutaSemilla = path.join(DIRECTORIO_DATOS_ESTATICO, nombreSemilla);
      const contenidoInicial = fs.existsSync(rutaSemilla) ? fs.readFileSync(rutaSemilla, 'utf-8') : '[]';
      fs.writeFileSync(archivoDestino, contenidoInicial, 'utf-8');
    }
  } catch {
    // Entorno con filesystem restringido: se delega al fallback de lectura
  }
}

export function inicializarAlmacenamiento(): void {
  for (const dir of [DIRECTORIO_UPLOADS, DIRECTORIO_DATOS]) {
    try {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    } catch {
      // Ignorar en directorios de solo lectura
    }
  }

  asegurarArchivoSemilla(ARCHIVO_MATERAS, 'materas.json');
  asegurarArchivoSemilla(ARCHIVO_PEDIDOS, 'orders.json');
  asegurarArchivoSemilla(ARCHIVO_CONTACTOS, 'contacts.json');
}
