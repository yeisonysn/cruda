import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { ETIQUETAS_ESTADO_PEDIDO, type EstadoPedido } from '../../compartido/constantes';
import { consultarPedido } from '../servicios/pedidosServicio';
import type { RespuestaPedido } from '../tipos/tienda';
import { obtenerMensajeError } from '../utilidades/errores';
import { formatearPrecioCop } from '../utilidades/formato';

interface PropiedadesModalRastreo {
  abierto: boolean;
  alCerrar: () => void;
}

export const ModalRastreo: React.FC<PropiedadesModalRastreo> = ({ abierto, alCerrar }) => {
  const dialogoRef = useRef<HTMLDialogElement>(null);
  const [codigo, setCodigo] = useState<string>('');
  const [pedido, setPedido] = useState<RespuestaPedido | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [buscando, setBuscando] = useState<boolean>(false);

  useEffect(() => {
    const dialogo = dialogoRef.current;
    if (!dialogo) return;
    if (abierto && !dialogo.open) {
      dialogo.showModal();
    } else if (!abierto && dialogo.open) {
      dialogo.close();
    }
  }, [abierto]);

  const manejarBuscar = async (e: React.FormEvent) => {
    e.preventDefault();
    const consulta = codigo.trim();
    if (!consulta) return;

    setBuscando(true);
    setError(null);
    setPedido(null);

    try {
      const encontrado = await consultarPedido(consulta);
      setPedido(encontrado);
    } catch (err: unknown) {
      setError(obtenerMensajeError(err, 'No fue posible localizar el pedido.'));
    } finally {
      setBuscando(false);
    }
  };

  const etiquetaEstado = pedido
    ? ETIQUETAS_ESTADO_PEDIDO[pedido.status as EstadoPedido]?.etiqueta || pedido.status
    : '';

  return (
    <dialog
      ref={dialogoRef}
      onClose={alCerrar}
      className="w-full max-w-md bg-[#FDFCFA] text-[#191B1B] border border-[#111313] p-6 shadow-2xl m-auto"
    >
      <div className="flex items-center justify-between pb-3 border-b border-[#EAE5DC] mb-4">
        <h3 className="font-serif text-xl text-[#111313]">Consultar Estado de Pedido</h3>
        <button type="button" onClick={alCerrar} className="p-1 hover:text-[#B6A17E]" aria-label="Cerrar rastreo">
          <X className="w-4 h-4" />
        </button>
      </div>

      <form onSubmit={manejarBuscar} className="space-y-3 mb-4">
        <div>
          <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">
            Código de Orden (Ej. CRU-2026-123456)
          </label>
          <input
            type="text"
            required
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="CRU-2026-123456"
            className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2.5 text-xs font-mono outline-none focus:border-[#111313]"
          />
        </div>
        <button
          type="submit"
          disabled={buscando}
          className="w-full py-2.5 bg-[#111313] disabled:opacity-50 text-[#FDFCFA] font-mono text-xs uppercase font-bold"
        >
          {buscando ? 'Consultando...' : 'Buscar Pedido'}
        </button>
      </form>

      {error && <p className="text-xs font-mono text-red-600 mb-2">{error}</p>}

      {pedido && (
        <div className="p-3.5 bg-[#FAF8F5] border border-[#EAE5DC] space-y-2 text-xs">
          <div className="flex justify-between items-center gap-2 font-mono">
            <span className="font-bold text-[#111313]">{pedido.orderNumber}</span>
            <span className="text-[#8C7A5E] uppercase text-[10px] font-semibold">{etiquetaEstado}</span>
          </div>
          <p className="text-[#5C5C57]">
            Cliente: {pedido.customer.fullName} · {pedido.customer.city}
          </p>
          <p className="font-mono text-[#111313] font-semibold">Total: ${formatearPrecioCop(pedido.total)} COP</p>
          {pedido.history.length > 0 && (
            <div className="pt-2 border-t border-[#EAE5DC] space-y-1">
              <span className="block font-mono text-[10px] uppercase text-[#8C8C87]">Último movimiento:</span>
              <p className="text-[11px] text-[#5C5C57]">{pedido.history[pedido.history.length - 1].note}</p>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
};
