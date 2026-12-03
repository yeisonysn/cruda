import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Box } from 'lucide-react';
import type { ProductoCatalogo } from '../../compartido/catalogo';
import { formatearPrecioCop } from '../utilidades/formato';
import { RenderArquitectonico } from '../visor3d/RenderArquitectonico';

interface PropiedadesCatalogo {
  productos: ProductoCatalogo[];
  alSeleccionarProducto: (producto: ProductoCatalogo) => void;
}

const CATEGORIAS_FILTRO = ['Todas', 'Serie Monolítica', 'Serie Facetada', 'Modelos STL'] as const;

export const CatalogoSeccion: React.FC<PropiedadesCatalogo> = ({
  productos,
  alSeleccionarProducto,
}) => {
  const [categoriaActiva, setCategoriaActiva] = useState<string>('Todas');

  const productosFiltrados = useMemo(() => {
    if (categoriaActiva === 'Todas') return productos;
    if (categoriaActiva === 'Modelos STL') return productos.filter((p) => p.geometryType === 'stl');
    return productos.filter((p) => p.collection === categoriaActiva);
  }, [productos, categoriaActiva]);

  return (
    <section id="coleccion" className="py-20 bg-[#111313] text-[#F1F0EB]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B6A17E] block mb-1.5">
              Catálogo Permanente &amp; Diseños STL
            </span>
            <h2 className="font-serif text-4xl sm:text-[52px] leading-[1.02] tracking-[-0.02em] font-normal text-[#F1F0EB]">
              Colección de <em className="italic">Materas</em>
            </h2>
          </div>

          <div className="flex flex-wrap gap-2 font-sans text-[11px] font-medium uppercase tracking-[0.1em]">
            {CATEGORIAS_FILTRO.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoriaActiva(cat)}
                className={`px-3.5 py-1.5 border transition-colors ${
                  categoriaActiva === cat
                    ? 'bg-[#B6A17E] text-[#111313] border-[#B6A17E] font-semibold'
                    : 'bg-[#181B1C] text-[#A7A7A2] border-[#2A2E30] hover:border-[#B6A17E] hover:text-[#F1F0EB]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {productosFiltrados.map((producto) => {
            const variantePrincipal = producto.variants[1] || producto.variants[0];
            return (
              <article
                key={producto.id}
                role="button"
                tabIndex={0}
                onClick={() => alSeleccionarProducto(producto)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    alSeleccionarProducto(producto);
                  }
                }}
                aria-label={`Ver detalle de ${producto.name}`}
                className="group border border-[#2A2E30] bg-[#181B1C] p-5 flex flex-col justify-between cursor-pointer hover:border-[#B6A17E] transition-all hover:shadow-lg text-left"
              >
                <div className="w-full aspect-[4/3] bg-[#EAE5DC]/15 border border-[#2A2E30] mb-5 overflow-hidden relative flex items-center justify-center">
                  {producto.imageUrl ? (
                    <>
                      <img
                        src={producto.imageUrl}
                        alt={producto.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#111313]/55 via-transparent to-transparent pointer-events-none" />
                      <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-widest text-[#111313] bg-[#B6A17E] px-2 py-0.5 font-semibold shadow-sm">
                        <Box className="w-2.5 h-2.5" />
                        <span>3D STL</span>
                      </span>
                    </>
                  ) : (
                    <RenderArquitectonico
                      geometryType={producto.geometryType}
                      colorHex={producto.defaultColorHex}
                      stlUrl={producto.stlUrl}
                      referenceCode={producto.reference}
                      dimensionsLabel={variantePrincipal?.dimensions}
                      showTechnicalLines={false}
                    />
                  )}
                  <span className="absolute top-2.5 left-2.5 font-mono text-[9px] uppercase tracking-widest text-[#F1F0EB] bg-[#111313]/85 px-2 py-0.5 border border-[#2E3335]">
                    {producto.reference}
                  </span>
                </div>

                <div className="space-y-1.5 mb-4">
                  <h3 className="font-serif text-[23px] leading-[1.15] tracking-[-0.015em] font-normal text-[#F1F0EB] group-hover:text-[#B6A17E] transition-colors">
                    {producto.name}
                  </h3>
                  <p className="font-mono text-[11px] tracking-[0.02em] text-[#A7A7A2]">
                    {variantePrincipal?.dimensions} · Concreto UHPC
                  </p>
                </div>

                <div className="pt-3 border-t border-[#2A2E30] flex items-center justify-between">
                  <span className="font-serif text-[22px] tracking-[-0.01em] font-normal text-[#F1F0EB]">
                    ${formatearPrecioCop(producto.basePriceCop)}{' '}
                    <span className="font-mono text-[10px] tracking-[0.08em] text-[#A7A7A2] font-normal">COP</span>
                  </span>

                  <span className="font-sans text-[11px] font-medium uppercase tracking-[0.1em] text-[#B6A17E] group-hover:translate-x-1 transition-transform flex items-center gap-1">
                    <span>Ver &amp; 3D</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
