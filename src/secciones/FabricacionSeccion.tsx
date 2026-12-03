import React from 'react';

const PILARES_FABRICACION = [
  {
    numero: '01',
    titulo: 'Matricería & Geometría 3D',
    descripcion:
      'Modelado paramétrico con tolerancias exactas. Matrices maquinadas que garantizan biseles limpios, aristas nítidas y espesores constantes de 18 mm.',
  },
  {
    numero: '02',
    titulo: 'Concreto UHPC (>65 MPa)',
    descripcion:
      'Mezcla mineral de ultra alto desempeño con agregados seleccionados, curado húmedo de 28 días y resistencia cuatro veces superior al concreto tradicional.',
  },
  {
    numero: '03',
    titulo: 'Sellado Nanométrico Hidrófugo',
    descripcion:
      'Tratamiento mate invisible que sella el poro capilar sin alterar la textura mineral, protegiendo la pieza contra humedad, manchas y rayos UV en exteriores.',
  },
] as const;

export const FabricacionSeccion: React.FC = () => {
  return (
    <section id="fabricacion" className="py-20 bg-[#16191A] border-y border-[#292B2B] text-[#A7A7A2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B6A17E] block mb-1.5">
            Taller &amp; Materialidad
          </span>
          <h2 className="font-serif text-4xl sm:text-[52px] leading-[1.04] tracking-[-0.02em] font-normal text-[#F1F0EB] mb-4">
            Diseñadas y fabricadas por <em className="italic">CRUDA</em>
          </h2>
          <p className="font-sans text-[15px] sm:text-base text-[#A7A7A2] font-normal leading-[1.68]">
            Cada matera es concebida digitalmente y vaciada artesanalmente en nuestro taller de Bogotá. Integramos modelado 3D preciso con formulaciones minerales de ultra alta resistencia.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {PILARES_FABRICACION.map((pilar) => (
            <div key={pilar.numero} className="border border-[#2A2E30] bg-[#181B1C] p-6 space-y-3">
              <div className="w-8 h-8 bg-[#111313] border border-[#2E3335] text-[#B6A17E] font-mono text-[11px] tracking-[0.08em] flex items-center justify-center font-medium">
                {pilar.numero}
              </div>
              <h3 className="font-serif text-[25px] leading-[1.15] tracking-[-0.015em] font-normal text-[#F1F0EB]">
                {pilar.titulo}
              </h3>
              <p className="font-sans text-[13px] text-[#B8B8B2] leading-[1.65]">{pilar.descripcion}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
