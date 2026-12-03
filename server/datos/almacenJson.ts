import fs from 'fs';
import { ARCHIVO_CONTACTOS, ARCHIVO_MATERAS, ARCHIVO_PEDIDOS } from '../configuracion/entorno.js';
import type { Matera, PedidoRegistro, RegistroContacto } from '../tipos/modelos.js';

function leerArchivoJson<T>(rutaArchivo: string, respaldo: T): T {
  try {
    return JSON.parse(fs.readFileSync(rutaArchivo, 'utf-8')) as T;
  } catch {
    return respaldo;
  }
}

function escribirArchivoJsonAtomico<T>(rutaArchivo: string, datos: T): void {
  const contenido = JSON.stringify(datos, null, 2);
  const rutaTemporal = `${rutaArchivo}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(rutaTemporal, contenido, 'utf-8');
    fs.renameSync(rutaTemporal, rutaArchivo);
  } catch {
    if (fs.existsSync(rutaTemporal)) {
      try {
        fs.unlinkSync(rutaTemporal);
      } catch {
        // Ignorar
      }
    }
    fs.writeFileSync(rutaArchivo, contenido, 'utf-8');
  }
}

export const leerMateras = (): Matera[] => leerArchivoJson<Matera[]>(ARCHIVO_MATERAS, []);
export const guardarMateras = (datos: Matera[]): void => escribirArchivoJsonAtomico(ARCHIVO_MATERAS, datos);

export const leerPedidos = (): PedidoRegistro[] => leerArchivoJson<PedidoRegistro[]>(ARCHIVO_PEDIDOS, []);
export const guardarPedidos = (datos: PedidoRegistro[]): void => escribirArchivoJsonAtomico(ARCHIVO_PEDIDOS, datos);

export const leerContactos = (): RegistroContacto[] => leerArchivoJson<RegistroContacto[]>(ARCHIVO_CONTACTOS, []);
export const guardarContactos = (datos: RegistroContacto[]): void =>
  escribirArchivoJsonAtomico(ARCHIVO_CONTACTOS, datos);
