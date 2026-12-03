import { useCallback, useEffect, useMemo, useState } from 'react';
import { calcularCostoEnvio, type ZonaEnvioId } from '../../compartido/catalogo';
import type { ItemCarrito } from '../tipos/tienda';

const CLAVE_ALMACEN_CARRITO = 'cruda_cart_v1';

export function usarCarrito(notificar?: (mensaje: string) => void) {
  const [carrito, setCarrito] = useState<ItemCarrito[]>(() => {
    try {
      const guardado = localStorage.getItem(CLAVE_ALMACEN_CARRITO);
      return guardado ? (JSON.parse(guardado) as ItemCarrito[]) : [];
    } catch {
      return [];
    }
  });

  const [zonaEnvio, setZonaEnvio] = useState<ZonaEnvioId>('BOGOTA');

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_ALMACEN_CARRITO, JSON.stringify(carrito));
    } catch {
      // Ignorar cuotas llenas en navegación privada
    }
  }, [carrito]);

  const agregarAlCarrito = useCallback(
    (item: Omit<ItemCarrito, 'cartItemId'>) => {
      const cartItemId = `${item.productId}-${item.size}-${item.finish}-${Date.now()}`;
      setCarrito((prev) => [...prev, { ...item, cartItemId }]);
      notificar?.(`"${item.name}" añadido al carrito.`);
    },
    [notificar]
  );

  const actualizarCantidad = useCallback((cartItemId: string, delta: number) => {
    setCarrito((prev) =>
      prev
        .map((item) => {
          if (item.cartItemId !== cartItemId) return item;
          const nuevaCantidad = item.quantity + delta;
          return nuevaCantidad > 0 ? { ...item, quantity: nuevaCantidad } : null;
        })
        .filter((item): item is ItemCarrito => item !== null)
    );
  }, []);

  const eliminarDelCarrito = useCallback((cartItemId: string) => {
    setCarrito((prev) => prev.filter((item) => item.cartItemId !== cartItemId));
  }, []);

  const vaciarCarrito = useCallback(() => {
    setCarrito([]);
  }, []);

  const subtotal = useMemo(() => carrito.reduce((acc, it) => acc + it.unitPrice * it.quantity, 0), [carrito]);
  const { tarifa: tarifaEnvio, costo: costoEnvio } = useMemo(
    () => calcularCostoEnvio(subtotal, zonaEnvio),
    [subtotal, zonaEnvio]
  );
  const total = subtotal + costoEnvio;
  const cantidadTotal = useMemo(() => carrito.reduce((acc, it) => acc + it.quantity, 0), [carrito]);

  return {
    carrito,
    zonaEnvio,
    setZonaEnvio,
    tarifaEnvio,
    subtotal,
    costoEnvio,
    total,
    cantidadTotal,
    agregarAlCarrito,
    actualizarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
  };
}
