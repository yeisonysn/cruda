import { useCallback, useState } from 'react';
import type { ProductoCatalogo } from '../compartido/catalogo';
import { TELEFONO_WHATSAPP } from '../compartido/constantes';
import { DrawerChatIa } from './chat/DrawerChatIa';
import { LimiteError } from './componentes/LimiteError';
import { usarCarrito } from './hooks/usarCarrito';
import { usarCatalogoStl } from './hooks/usarCatalogoStl';
import { usarToast } from './hooks/usarToast';
import { ModalAdmin } from './modales/ModalAdmin';
import { ModalCarrito } from './modales/ModalCarrito';
import { ModalProducto } from './modales/ModalProducto';
import { ModalRastreo } from './modales/ModalRastreo';
import { CatalogoSeccion } from './secciones/CatalogoSeccion';
import { ContactoSeccion } from './secciones/ContactoSeccion';
import { Encabezado } from './secciones/Encabezado';
import { FabricacionSeccion } from './secciones/FabricacionSeccion';
import { PiePagina } from './secciones/PiePagina';
import { PortadaHero } from './secciones/PortadaHero';
import { RedesSeccion } from './secciones/RedesSeccion';
import type { ArticuloPersonalizadoLab } from './tipos/tienda';
import { Laboratorio3D } from './visor3d/Laboratorio3D';

export function App() {
  const { mensajeToast, mostrarToast } = usarToast();
  const {
    materasStl,
    urlStlSeleccionado,
    setUrlStlSeleccionado,
    todosLosProductos,
    agregarMateraLocal,
    eliminarMateraLocal,
    vaciarMaterasLocal,
  } = usarCatalogoStl();

  const {
    carrito,
    zonaEnvio,
    setZonaEnvio,
    subtotal,
    costoEnvio,
    total,
    cantidadTotal,
    agregarAlCarrito,
    actualizarCantidad,
    eliminarDelCarrito,
    vaciarCarrito,
  } = usarCarrito(mostrarToast);

  const [productoActivo, setProductoActivo] = useState<ProductoCatalogo | null>(null);
  const [carritoAbierto, setCarritoAbierto] = useState<boolean>(false);
  const [rastreoAbierto, setRastreoAbierto] = useState<boolean>(false);
  const [adminAbierto, setAdminAbierto] = useState<boolean>(false);
  const [chatIaAbierto, setChatIaAbierto] = useState<boolean>(false);

  const manejarAgregarDesdeLab = useCallback(
    (item: ArticuloPersonalizadoLab) => {
      agregarAlCarrito({
        productId: item.productId,
        sku: item.sku,
        name: item.name,
        size: item.size,
        finish: item.finishName,
        colorHex: item.colorHex,
        unitPrice: item.priceCop,
        quantity: 1,
        isCustomStl: item.isCustomStl,
        leadTimeDays: item.isCustomStl ? 10 : 5,
      });
      setCarritoAbierto(true);
    },
    [agregarAlCarrito]
  );

  return (
    <LimiteError>
      <div className="min-h-screen bg-[#111313] text-[#F1F0EB] font-sans selection:bg-[#B6A17E]/30 flex flex-col">
        <Encabezado
          cantidadCarrito={cantidadTotal}
          alAbrirChatIa={() => setChatIaAbierto(true)}
          alAbrirCarrito={() => setCarritoAbierto(true)}
        />

        <main className="flex-1">
          <PortadaHero />

          <Laboratorio3D
            stlMateras={materasStl}
            selectedStlUrl={urlStlSeleccionado}
            onSelectStlUrl={setUrlStlSeleccionado}
            onAddCustomToCart={manejarAgregarDesdeLab}
            whatsappPhone={TELEFONO_WHATSAPP}
          />

          <CatalogoSeccion
            productos={todosLosProductos}
            alSeleccionarProducto={setProductoActivo}
          />

          <FabricacionSeccion />
          <RedesSeccion />
          <ContactoSeccion />
        </main>

        <PiePagina
          alAbrirRastreo={() => setRastreoAbierto(true)}
          alAbrirAdmin={() => setAdminAbierto(true)}
        />

        <ModalProducto
          producto={productoActivo}
          alCerrar={() => setProductoActivo(null)}
          alAgregarAlCarrito={agregarAlCarrito}
        />

        <ModalCarrito
          abierto={carritoAbierto}
          alCerrar={() => setCarritoAbierto(false)}
          carrito={carrito}
          zonaEnvio={zonaEnvio}
          alCambiarZonaEnvio={setZonaEnvio}
          subtotal={subtotal}
          costoEnvio={costoEnvio}
          total={total}
          alActualizarCantidad={actualizarCantidad}
          alEliminarItem={eliminarDelCarrito}
          alVaciarCarrito={vaciarCarrito}
          notificar={mostrarToast}
        />

        <ModalRastreo
          abierto={rastreoAbierto}
          alCerrar={() => setRastreoAbierto(false)}
        />

        <ModalAdmin
          abierto={adminAbierto}
          alCerrar={() => setAdminAbierto(false)}
          materasStl={materasStl}
          todosLosProductos={todosLosProductos}
          alAgregarMatera={agregarMateraLocal}
          alEliminarMatera={eliminarMateraLocal}
          alVaciarMateras={vaciarMaterasLocal}
          alAbrirProducto={setProductoActivo}
          notificar={mostrarToast}
        />

        <DrawerChatIa
          isOpen={chatIaAbierto}
          onOpen={() => setChatIaAbierto(true)}
          onClose={() => setChatIaAbierto(false)}
        />

        {mensajeToast && (
          <div
            role="status"
            className="fixed bottom-20 right-6 z-50 bg-[#111313] text-[#FDFCFA] font-mono text-xs px-4 py-2.5 border border-[#B6A17E]/40 shadow-xl"
          >
            {mensajeToast}
          </div>
        )}
      </div>
    </LimiteError>
  );
}

export default App;
