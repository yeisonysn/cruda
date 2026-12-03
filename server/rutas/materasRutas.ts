import { Router } from 'express';
import multer from 'multer';
import { ID_TIENDA_PRINCIPAL } from '../../compartido/constantes.js';
import {
  eliminarArchivoPorRuta,
  eliminarArchivoSubido,
  subirArchivosMatera,
} from '../configuracion/archivos.js';
import { guardarMateras, leerMateras } from '../datos/almacenJson.js';
import { verificarToken } from '../middlewares/autenticacion.js';
import type { Matera } from '../tipos/modelos.js';

export const materasRutas = Router();

materasRutas.get('/materas', (_req, res) => {
  const activas = leerMateras().filter((m) => !m.deletedAt);
  res.json(activas);
});

materasRutas.post('/materas', verificarToken, (req, res) => {
  subirArchivosMatera.fields([
    { name: 'stl', maxCount: 1 },
    { name: 'foto', maxCount: 1 },
  ])(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(400).json({ error: 'El archivo supera el límite de 20 MB.' });
        return;
      }
      res.status(400).json({ error: `Error al subir archivo: ${err.message}` });
      return;
    }
    if (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Error al procesar archivos.' });
      return;
    }

    const archivos = (req.files || {}) as { stl?: Express.Multer.File[]; foto?: Express.Multer.File[] };
    const archivoStl = archivos.stl?.[0];
    const archivoFoto = archivos.foto?.[0];

    const limpiarSubidos = () => {
      eliminarArchivoPorRuta(archivoStl?.path);
      eliminarArchivoPorRuta(archivoFoto?.path);
    };

    const {
      nombre,
      descripcion,
      precio,
      color,
      categoria,
      acabado,
      dimensiones,
      pesoKg,
      bajoPedido,
      tiempoFabricacionDias,
    } = (req.body || {}) as Record<string, string | undefined>;

    if (!archivoStl) {
      limpiarSubidos();
      res.status(400).json({ error: 'Se requiere un archivo .stl.' });
      return;
    }
    if (!nombre?.trim() || precio === undefined) {
      limpiarSubidos();
      res.status(400).json({ error: 'El nombre y el precio son obligatorios.' });
      return;
    }

    const precioNumero = Math.round(parseFloat(precio));
    if (Number.isNaN(precioNumero) || precioNumero < 0) {
      limpiarSubidos();
      res.status(400).json({ error: 'El precio debe ser un número entero válido en COP.' });
      return;
    }

    const ahora = Date.now();
    const nuevaMatera: Matera = {
      id: `mat-${ahora}`,
      storeId: ID_TIENDA_PRINCIPAL,
      sku: `STL-${ahora.toString().slice(-5)}`,
      nombre: nombre.trim(),
      descripcion: descripcion?.trim() || 'Pieza arquitectónica personalizada en concreto UHPC.',
      precio: precioNumero,
      color: color || '#A7A7A2',
      categoria: categoria || 'Personalizados STL',
      acabado: acabado || 'Sellado Mate Suizo',
      dimensiones: dimensiones || '25 × 25 × 30 cm',
      pesoKg: pesoKg ? parseFloat(pesoKg) : 6.5,
      bajoPedido: bajoPedido !== 'false',
      tiempoFabricacionDias: tiempoFabricacionDias ? parseInt(tiempoFabricacionDias, 10) : 10,
      stock: 5,
      isActive: true,
      deletedAt: null,
      archivo: archivoStl.filename,
      archivoUrl: `/uploads/${archivoStl.filename}`,
      imagen: archivoFoto?.filename,
      imagenUrl: archivoFoto ? `/uploads/${archivoFoto.filename}` : undefined,
      creadoEn: new Date(ahora).toISOString(),
    };

    const materas = leerMateras();
    materas.push(nuevaMatera);
    guardarMateras(materas);

    res.status(201).json({ mensaje: 'Matera registrada correctamente.', matera: nuevaMatera });
  });
});

materasRutas.patch('/materas/:id', verificarToken, (req, res) => {
  const { id } = req.params;
  const { color, nombre, descripcion, precio, isActive } = (req.body || {}) as Partial<Matera>;
  const materas = leerMateras();
  const indice = materas.findIndex((m) => m.id === id && !m.deletedAt);

  if (indice === -1) {
    res.status(404).json({ error: 'Matera no encontrada.' });
    return;
  }

  if (color !== undefined) materas[indice].color = color;
  if (nombre !== undefined) materas[indice].nombre = nombre.trim();
  if (descripcion !== undefined) materas[indice].descripcion = descripcion.trim();
  if (precio !== undefined && !Number.isNaN(Number(precio)) && Number(precio) >= 0) {
    materas[indice].precio = Math.round(Number(precio));
  }
  if (isActive !== undefined) materas[indice].isActive = Boolean(isActive);

  guardarMateras(materas);
  res.json({ mensaje: 'Matera actualizada.', matera: materas[indice] });
});

materasRutas.delete('/materas', verificarToken, (_req, res) => {
  const materas = leerMateras();
  const totalEliminadas = materas.length;

  for (const matera of materas) {
    eliminarArchivoSubido(matera.archivo);
    eliminarArchivoSubido(matera.imagen);
  }

  guardarMateras([]);
  res.json({ mensaje: `Se eliminaron ${totalEliminadas} modelos STL.`, deletedCount: totalEliminadas });
});

materasRutas.delete('/materas/:id', verificarToken, (req, res) => {
  const { id } = req.params;
  const materas = leerMateras();
  const indice = materas.findIndex((m) => m.id === id);

  if (indice === -1) {
    res.status(404).json({ error: 'Matera no encontrada.' });
    return;
  }

  const [eliminada] = materas.splice(indice, 1);
  guardarMateras(materas);

  eliminarArchivoSubido(eliminada.archivo);
  eliminarArchivoSubido(eliminada.imagen);

  res.json({ mensaje: `Matera "${eliminada.nombre}" eliminada correctamente.` });
});
