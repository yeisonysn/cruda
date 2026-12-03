import React, { useEffect, useRef, useState } from 'react';
import { Box, Eye, Trash2, X } from 'lucide-react';
import {
  ETIQUETAS_ESTADO_PEDIDO,
  TRANSICIONES_PEDIDO_VALIDAS,
  type EstadoPedido,
} from '../../compartido/constantes';
import type { ProductoCatalogo } from '../../compartido/catalogo';
import { iniciarSesionAdmin } from '../servicios/adminServicio';
import { eliminarMatera, eliminarTodasLasMateras, subirMatera } from '../servicios/materasServicio';
import { actualizarEstadoPedido, obtenerPedidosAdmin } from '../servicios/pedidosServicio';
import type { MateraStlServidor, RespuestaPedido } from '../tipos/tienda';
import { obtenerMensajeError } from '../utilidades/errores';
import { formatearPrecioCop } from '../utilidades/formato';

interface PropiedadesModalAdmin {
  abierto: boolean;
  alCerrar: () => void;
  materasStl: MateraStlServidor[];
  todosLosProductos: ProductoCatalogo[];
  alAgregarMatera: (matera: MateraStlServidor) => void;
  alEliminarMatera: (id: string) => void;
  alVaciarMateras: () => void;
  alAbrirProducto: (producto: ProductoCatalogo) => void;
  notificar: (mensaje: string) => void;
}

export const ModalAdmin: React.FC<PropiedadesModalAdmin> = ({
  abierto,
  alCerrar,
  materasStl,
  todosLosProductos,
  alAgregarMatera,
  alEliminarMatera,
  alVaciarMateras,
  alAbrirProducto,
  notificar,
}) => {
  const dialogoRef = useRef<HTMLDialogElement>(null);
  const stlInputRef = useRef<HTMLInputElement>(null);
  const fotoInputRef = useRef<HTMLInputElement>(null);

  const [pestana, setPestana] = useState<'stl' | 'orders'>('stl');
  const [usuario, setUsuario] = useState<string>('');
  const [clave, setClave] = useState<string>('');
  const [errorLogin, setErrorLogin] = useState<string | null>(null);
  const [token, setToken] = useState<string>('');

  const [nombreModelo, setNombreModelo] = useState<string>('');
  const [precioModelo, setPrecioModelo] = useState<string>('185000');
  const [descripcionModelo, setDescripcionModelo] = useState<string>('');
  const [archivoStl, setArchivoStl] = useState<File | null>(null);
  const [archivoFoto, setArchivoFoto] = useState<File | null>(null);
  const [previewFotoUrl, setPreviewFotoUrl] = useState<string | null>(null);
  const [estadoSubida, setEstadoSubida] = useState<{ texto: string; error: boolean } | null>(null);
  const [subiendoStl, setSubiendoStl] = useState<boolean>(false);
  const [eliminandoTodos, setEliminandoTodos] = useState<boolean>(false);
  const [confirmandoBorradoMasivo, setConfirmandoBorradoMasivo] = useState<boolean>(false);
  const [ultimaMateraId, setUltimaMateraId] = useState<string | null>(null);

  const [pedidosAdmin, setPedidosAdmin] = useState<RespuestaPedido[]>([]);
  const [actualizandoPedidoId, setActualizandoPedidoId] = useState<string | null>(null);

  useEffect(() => {
    const dialogo = dialogoRef.current;
    if (!dialogo) return;
    if (abierto && !dialogo.open) {
      dialogo.showModal();
    } else if (!abierto && dialogo.open) {
      dialogo.close();
    }
  }, [abierto]);

  useEffect(() => {
    return () => {
      if (previewFotoUrl) URL.revokeObjectURL(previewFotoUrl);
    };
  }, [previewFotoUrl]);

  const cargarPedidos = async (jwtToken: string) => {
    try {
      const lista = await obtenerPedidosAdmin(jwtToken);
      setPedidosAdmin(lista);
    } catch (err: unknown) {
      console.warn('Error cargando órdenes admin:', obtenerMensajeError(err));
    }
  };

  const manejarLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorLogin(null);
    const usuarioLimpio = usuario.trim();

    try {
      const jwtToken = await iniciarSesionAdmin(usuarioLimpio, clave);
      setToken(jwtToken);
      setClave('');
      notificar('Sesión administrativa iniciada');
      await cargarPedidos(jwtToken);
    } catch (err: unknown) {
      setErrorLogin(obtenerMensajeError(err, 'Usuario o contraseña incorrectos.'));
    }
  };

  const cambiarArchivoFoto = (archivo: File | null) => {
    setPreviewFotoUrl((anterior) => {
      if (anterior) URL.revokeObjectURL(anterior);
      return archivo ? URL.createObjectURL(archivo) : null;
    });
    setArchivoFoto(archivo);
  };

  const limpiarFormularioStl = () => {
    setNombreModelo('');
    setDescripcionModelo('');
    setArchivoStl(null);
    cambiarArchivoFoto(null);
    if (stlInputRef.current) stlInputRef.current.value = '';
    if (fotoInputRef.current) fotoInputRef.current.value = '';
  };

  const manejarSubidaStl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!archivoStl || !token) return;

    setSubiendoStl(true);
    setUltimaMateraId(null);
    setEstadoSubida({ texto: 'Subiendo foto de presentación y archivo STL...', error: false });

    try {
      const fd = new FormData();
      fd.append('stl', archivoStl);
      if (archivoFoto) fd.append('foto', archivoFoto);
      fd.append('nombre', nombreModelo.trim());
      fd.append('precio', precioModelo);
      fd.append('descripcion', descripcionModelo.trim());

      const nuevaMatera = await subirMatera(token, fd);
      alAgregarMatera(nuevaMatera);
      setUltimaMateraId(nuevaMatera.id);
      setEstadoSubida({
        texto: `¡"${nuevaMatera.nombre}" registrado correctamente con Foto + 3D STL!`,
        error: false,
      });
      limpiarFormularioStl();
      notificar('Nueva pieza Foto + STL lista en el catálogo');
    } catch (err: unknown) {
      setEstadoSubida({
        texto: obtenerMensajeError(err, 'No se pudo subir el modelo al servidor.'),
        error: true,
      });
    } finally {
      setSubiendoStl(false);
    }
  };

  const manejarEliminarUno = async (id: string, nombre: string) => {
    if (!token) return;
    try {
      await eliminarMatera(token, id);
      alEliminarMatera(id);
      notificar(`Matera "${nombre}" eliminada.`);
    } catch (err: unknown) {
      setEstadoSubida({
        texto: obtenerMensajeError(err, `Error al eliminar "${nombre}".`),
        error: true,
      });
    }
  };

  const manejarEliminarTodos = async () => {
    if (!token || materasStl.length === 0) return;
    setEliminandoTodos(true);
    try {
      await eliminarTodasLasMateras(token);
      alVaciarMateras();
      setUltimaMateraId(null);
      setConfirmandoBorradoMasivo(false);
      setEstadoSubida({ texto: 'Todos los modelos STL fueron eliminados.', error: false });
      notificar('Todos los modelos STL fueron eliminados');
    } catch (err: unknown) {
      setEstadoSubida({
        texto: obtenerMensajeError(err, 'No fue posible eliminar los modelos STL.'),
        error: true,
      });
    } finally {
      setEliminandoTodos(false);
    }
  };

  const manejarCambioEstadoPedido = async (idPedido: string, nuevoEstado: EstadoPedido) => {
    if (!token) return;
    setActualizandoPedidoId(idPedido);
    try {
      const actualizado = await actualizarEstadoPedido(token, idPedido, nuevoEstado);
      setPedidosAdmin((prev) => prev.map((p) => (p.id === actualizado.id ? actualizado : p)));
      notificar(`Pedido ${actualizado.orderNumber} actualizado a ${ETIQUETAS_ESTADO_PEDIDO[nuevoEstado].etiqueta}`);
    } catch (err: unknown) {
      notificar(obtenerMensajeError(err, 'Error al actualizar estado del pedido.'));
    } finally {
      setActualizandoPedidoId(null);
    }
  };

  return (
    <dialog
      ref={dialogoRef}
      onClose={alCerrar}
      className="w-full max-w-2xl bg-[#FDFCFA] text-[#191B1B] border border-[#111313] p-6 shadow-2xl m-auto"
    >
      <div className="flex items-center justify-between pb-3 border-b border-[#EAE5DC] mb-4">
        <h3 className="font-serif text-2xl text-[#111313]">Panel de Administración</h3>
        <button type="button" onClick={alCerrar} className="p-1 hover:text-[#B6A17E]" aria-label="Cerrar panel admin">
          <X className="w-5 h-5" />
        </button>
      </div>

      {!token ? (
        <form onSubmit={manejarLogin} className="space-y-4 max-w-sm mx-auto py-6">
          <div>
            <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Usuario Administrador</label>
            <input
              type="text"
              required
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              placeholder="admin"
              autoComplete="username"
              className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2.5 text-xs font-mono outline-none focus:border-[#111313]"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">
              Contraseña de Administrador
            </label>
            <input
              type="password"
              required
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              placeholder="••••"
              autoComplete="current-password"
              className="w-full bg-[#FAF8F5] border border-[#EAE5DC] p-2.5 text-xs font-mono outline-none focus:border-[#111313]"
            />
          </div>
          {errorLogin && <p className="text-xs font-mono text-red-600">{errorLogin}</p>}
          <button
            type="submit"
            className="w-full py-2.5 bg-[#111313] hover:bg-[#2B2D2D] text-[#FDFCFA] font-mono text-xs uppercase font-bold transition-colors"
          >
            Ingresar a Modo Admin
          </button>
        </form>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-[#EAE5DC] pb-2 font-mono text-xs">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPestana('stl')}
                className={`px-3 py-1 uppercase ${pestana === 'stl' ? 'bg-[#111313] text-[#FDFCFA]' : 'text-[#8C8C87]'}`}
              >
                Subir Modelos STL
              </button>
              <button
                type="button"
                onClick={() => {
                  setPestana('orders');
                  cargarPedidos(token);
                }}
                className={`px-3 py-1 uppercase ${pestana === 'orders' ? 'bg-[#111313] text-[#FDFCFA]' : 'text-[#8C8C87]'}`}
              >
                Pedidos ({pedidosAdmin.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setToken('');
                setPedidosAdmin([]);
              }}
              className="text-[10px] uppercase text-[#8C8C87] hover:text-[#111313]"
            >
              Cerrar sesión
            </button>
          </div>

          {pestana === 'stl' && (
            <div className="space-y-6">
              <form onSubmit={manejarSubidaStl} className="space-y-3.5 bg-[#FAF8F5] p-4 border border-[#EAE5DC]">
                <div>
                  <h4 className="font-serif text-lg text-[#111313]">Nueva Pieza: Foto + Modelo 3D (.STL)</h4>
                  <p className="font-mono text-[10px] text-[#8C8C87]">
                    La foto queda como presentación en catálogo y el STL como visualización 3D interactiva.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Nombre *</label>
                    <input
                      type="text"
                      required
                      value={nombreModelo}
                      onChange={(e) => setNombreModelo(e.target.value)}
                      placeholder="Ej. Matera Cilíndrica Especial"
                      className="w-full bg-[#FDFCFA] border border-[#EAE5DC] p-2 text-xs outline-none focus:border-[#111313]"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Precio (COP)</label>
                    <input
                      type="number"
                      min="0"
                      value={precioModelo}
                      onChange={(e) => setPrecioModelo(e.target.value)}
                      className="w-full bg-[#FDFCFA] border border-[#EAE5DC] p-2 text-xs font-mono outline-none focus:border-[#111313]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase text-[#8C8C87] mb-1">Descripción breve</label>
                  <input
                    type="text"
                    value={descripcionModelo}
                    onChange={(e) => setDescripcionModelo(e.target.value)}
                    placeholder="Ej. Concreto UHPC acabado mate con aristas biseladas"
                    className="w-full bg-[#FDFCFA] border border-[#EAE5DC] p-2 text-xs outline-none focus:border-[#111313]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="block font-mono text-[10px] uppercase text-[#8C8C87]">
                      Foto de Presentación (JPG / PNG / WEBP)
                    </label>
                    <input
                      ref={fotoInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={(e) => cambiarArchivoFoto(e.target.files?.[0] ?? null)}
                      className="w-full bg-[#FDFCFA] border border-[#EAE5DC] p-2 text-xs font-mono text-[#5C5C57]"
                    />
                    {previewFotoUrl && (
                      <div className="flex items-center gap-2.5 p-1.5 bg-[#FDFCFA] border border-[#EAE5DC]">
                        <img
                          src={previewFotoUrl}
                          alt="Vista previa de presentación"
                          className="w-12 h-12 object-cover border border-[#EAE5DC]"
                        />
                        <span className="font-mono text-[10px] text-[#5C5C57] truncate">
                          Portada lista: {archivoFoto?.name}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-mono text-[10px] uppercase text-[#8C8C87]">
                      Archivo 3D .STL (máx. 20 MB) *
                    </label>
                    <input
                      ref={stlInputRef}
                      type="file"
                      required
                      accept=".stl"
                      onChange={(e) => setArchivoStl(e.target.files?.[0] ?? null)}
                      className="w-full bg-[#FDFCFA] border border-[#EAE5DC] p-2 text-xs font-mono text-[#5C5C57]"
                    />
                    {archivoStl && (
                      <p className="font-mono text-[10px] text-[#8C7A5E] truncate">
                        3D listo: {archivoStl.name} ({(archivoStl.size / 1024 / 1024).toFixed(2)} MB)
                      </p>
                    )}
                  </div>
                </div>

                {estadoSubida && (
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-[#FDFCFA] border border-[#EAE5DC]">
                    <p className={`text-xs font-mono ${estadoSubida.error ? 'text-red-600' : 'text-emerald-700'}`}>
                      {estadoSubida.texto}
                    </p>
                    {ultimaMateraId && (
                      <button
                        type="button"
                        onClick={() => {
                          const creado = todosLosProductos.find((p) => p.id === ultimaMateraId);
                          if (creado) {
                            alCerrar();
                            alAbrirProducto(creado);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 bg-[#111313] hover:bg-[#B6A17E] text-[#FDFCFA] hover:text-[#111313] font-mono text-[10px] uppercase tracking-wider transition-colors"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Ver nueva ficha</span>
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={subiendoStl}
                  className="w-full py-2.5 bg-[#111313] hover:bg-[#2B2D2D] disabled:opacity-50 text-[#FDFCFA] font-mono text-xs uppercase font-bold transition-colors"
                >
                  {subiendoStl ? 'Creando ficha Foto + 3D...' : 'Subir y Crear Nueva Ficha Foto + STL'}
                </button>
              </form>

              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h4 className="font-serif text-lg text-[#111313]">
                    Modelos STL Registrados ({materasStl.length})
                  </h4>
                  {materasStl.length > 0 && !confirmandoBorradoMasivo && (
                    <button
                      type="button"
                      onClick={() => setConfirmandoBorradoMasivo(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-red-300 bg-red-50 hover:bg-red-700 text-red-700 hover:text-white font-mono text-[10px] uppercase tracking-wider font-semibold transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Borrar todos los STLs</span>
                    </button>
                  )}
                  {confirmandoBorradoMasivo && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={manejarEliminarTodos}
                        disabled={eliminandoTodos}
                        className="px-3 py-1.5 bg-red-700 text-white font-mono text-[10px] uppercase font-bold disabled:opacity-50"
                      >
                        {eliminandoTodos ? 'Borrando...' : 'Confirmar borrado'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmandoBorradoMasivo(false)}
                        className="px-2.5 py-1.5 border border-[#EAE5DC] font-mono text-[10px] uppercase"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>

                {materasStl.length === 0 ? (
                  <p className="font-mono text-xs text-[#8C8C87] text-center py-6 border border-dashed border-[#EAE5DC] bg-[#FAF8F5]">
                    No hay modelos STL subidos actualmente. Sube una Foto + archivo .STL arriba para crear una ficha.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto">
                    {materasStl.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between gap-3 p-2.5 border border-[#EAE5DC] bg-[#FDFCFA] text-xs font-mono"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 shrink-0 border border-[#EAE5DC] bg-[#FAF8F5] overflow-hidden flex items-center justify-center">
                            {m.imagenUrl ? (
                              <img src={m.imagenUrl} alt={m.nombre} className="w-full h-full object-cover" />
                            ) : (
                              <Box className="w-4 h-4 text-[#8C7A5E]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <strong className="block truncate">
                              {m.nombre} — ${formatearPrecioCop(m.precio)} COP
                            </strong>
                            <span className="block text-[10px] text-[#8C8C87] truncate">
                              {m.imagenUrl ? 'Foto + ' : ''}STL: {m.archivo}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            title="Ver ficha Foto + 3D"
                            onClick={() => {
                              const prod = todosLosProductos.find((p) => p.id === m.id);
                              if (prod) {
                                alCerrar();
                                alAbrirProducto(prod);
                              }
                            }}
                            className="p-1.5 border border-[#EAE5DC] hover:border-[#111313] text-[#111313] transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Eliminar modelo"
                            onClick={() => manejarEliminarUno(m.id, m.nombre)}
                            className="p-1.5 text-red-700 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {pestana === 'orders' && (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {pedidosAdmin.length === 0 ? (
                <p className="font-mono text-xs text-[#8C8C87] text-center py-6">No hay pedidos registrados aún.</p>
              ) : (
                pedidosAdmin.map((o) => {
                  const estadoActual = o.status as EstadoPedido;
                  const siguientes = TRANSICIONES_PEDIDO_VALIDAS[estadoActual] || [];
                  return (
                    <div key={o.id} className="p-3 border border-[#EAE5DC] bg-[#FAF8F5] text-xs space-y-2">
                      <div className="flex justify-between font-mono font-bold">
                        <span>{o.orderNumber}</span>
                        <span className="text-[#8C7A5E]">
                          {ETIQUETAS_ESTADO_PEDIDO[estadoActual]?.etiqueta || o.status}
                        </span>
                      </div>
                      <p className="text-[#5C5C57]">
                        Cliente: {o.customer.fullName} · {o.customer.phone} · {o.customer.city}
                      </p>
                      <p className="font-mono font-semibold">Total: ${formatearPrecioCop(o.total)} COP</p>

                      {siguientes.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#EAE5DC]">
                          {siguientes.map((sig) => (
                            <button
                              key={sig}
                              type="button"
                              disabled={actualizandoPedidoId === o.id}
                              onClick={() => manejarCambioEstadoPedido(o.id, sig)}
                              className="px-2.5 py-1 bg-[#111313] hover:bg-[#B6A17E] text-[#FDFCFA] hover:text-[#111313] font-mono text-[10px] uppercase transition-colors disabled:opacity-50"
                            >
                              → {ETIQUETAS_ESTADO_PEDIDO[sig].etiqueta}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      )}
    </dialog>
  );
};
