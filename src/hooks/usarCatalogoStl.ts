import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  COLECCION_PERMANENTE,
  calcularPrecioStlPorEscala,
  type ProductoCatalogo,
} from '../../compartido/catalogo';
import { obtenerMateras } from '../servicios/materasServicio';
import type { MateraStlServidor } from '../tipos/tienda';

export function usarCatalogoStl() {
  const [materasStl, setMaterasStl] = useState<MateraStlServidor[]>([]);
  const [urlStlSeleccionado, setUrlStlSeleccionado] = useState<string>('');

  const recargarMateras = useCallback(async () => {
    try {
      const datos = await obtenerMateras();
      setMaterasStl(datos);
      setUrlStlSeleccionado((actual) => (actual || datos.length === 0 ? actual : datos[0].archivoUrl));
    } catch (e) {
      console.warn('Backend API no disponible en este momento:', e);
    }
  }, []);

  useEffect(() => {
    recargarMateras();
  }, [recargarMateras]);

  const agregarMateraLocal = useCallback((matera: MateraStlServidor) => {
    setMaterasStl((prev) => [...prev, matera]);
    setUrlStlSeleccionado(matera.archivoUrl);
  }, []);

  const eliminarMateraLocal = useCallback((id: string) => {
    setMaterasStl((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const vaciarMaterasLocal = useCallback(() => {
    setMaterasStl([]);
    setUrlStlSeleccionado('');
  }, []);

  const todosLosProductos: ProductoCatalogo[] = useMemo(() => {
    const productosStl: ProductoCatalogo[] = materasStl.map((stl) => {
      const precioBase = stl.precio > 0 ? stl.precio : 185000;
      return {
        id: stl.id,
        reference: `STL-${stl.id.slice(-4).toUpperCase()}`,
        slug: `matera-stl-${stl.id}`,
        name: stl.nombre,
        subtitle: 'Modelo tridimensional personalizado cargado en servidor',
        collection: 'Personalizados STL',
        description: stl.descripcion || 'Pieza escultórica moldeada a partir de modelo geométrico STL exclusivo.',
        architecturalNotes: 'Matriz parametrizada fabricada bajo tolerancia de 0.5 mm en concreto UHPC sellado.',
        basePriceCop: precioBase,
        inStock: false,
        stockCount: 0,
        madeToOrder: true,
        leadTimeDays: 10,
        geometryType: 'stl',
        stlUrl: stl.archivoUrl,
        imageUrl: stl.imagenUrl,
        defaultColorHex: stl.color || '#A7A7A2',
        drainageIncluded: true,
        indoorOutdoor: 'Todo Clima (Sellado Hidrófugo)',
        variants: [
          {
            size: 'S',
            label: 'Escala S',
            dimensions: 'Ø 18 × H 20 cm',
            weightKg: 3.5,
            priceCop: calcularPrecioStlPorEscala(precioBase, 'S'),
            skuSuffix: 'S',
          },
          {
            size: 'M',
            label: 'Escala M',
            dimensions: 'Ø 26 × H 30 cm',
            weightKg: 8.2,
            priceCop: calcularPrecioStlPorEscala(precioBase, 'M'),
            skuSuffix: 'M',
          },
          {
            size: 'L',
            label: 'Escala L',
            dimensions: 'Ø 34 × H 40 cm',
            weightKg: 14.5,
            priceCop: calcularPrecioStlPorEscala(precioBase, 'L'),
            skuSuffix: 'L',
          },
        ],
      };
    });

    return [...COLECCION_PERMANENTE, ...productosStl];
  }, [materasStl]);

  return {
    materasStl,
    urlStlSeleccionado,
    setUrlStlSeleccionado,
    todosLosProductos,
    recargarMateras,
    agregarMateraLocal,
    eliminarMateraLocal,
    vaciarMaterasLocal,
  };
}
