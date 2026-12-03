import React from 'react';
import { CORREO_CONTACTO } from '../../compartido/constantes';

interface PropiedadesPiePagina {
  alAbrirRastreo: () => void;
  alAbrirAdmin: () => void;
}

export const PiePagina: React.FC<PropiedadesPiePagina> = ({ alAbrirRastreo, alAbrirAdmin }) => {
  return (
    <footer className="border-t border-[#292B2B] bg-[#16191A] py-12 text-[#A7A7A2] font-sans text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <span className="font-sans text-base tracking-[0.32em] uppercase text-[#F1F0EB] font-semibold">CRUDA</span>
          <span className="font-mono text-[11px] text-[#A7A7A2]">· Concreto como Expresión de Diseño</span>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-[11px] font-medium uppercase tracking-[0.1em]">
          <a href="#visualizador-3d" className="hover:text-[#F1F0EB] transition-colors">
            Explorar 3D
          </a>
          <a href="#coleccion" className="hover:text-[#F1F0EB] transition-colors">
            Catálogo
          </a>
          <a href="#fabricacion" className="hover:text-[#F1F0EB] transition-colors">
            Fabricación
          </a>
          <a href="#contacto" className="hover:text-[#F1F0EB] transition-colors">
            Contacto
          </a>
          <a
            href={`mailto:${CORREO_CONTACTO}`}
            className="hover:text-[#F1F0EB] lowercase tracking-normal font-mono transition-colors"
          >
            {CORREO_CONTACTO}
          </a>
          <button
            type="button"
            onClick={alAbrirRastreo}
            className="text-[#B6A17E] hover:underline"
          >
            Rastrear Pedido
          </button>
          <button
            type="button"
            onClick={alAbrirAdmin}
            className="text-[#A7A7A2] hover:text-[#F1F0EB] hover:underline transition-colors"
          >
            Modo Admin
          </button>
        </div>

        <div className="text-[10px]">
          © {new Date().getFullYear()} CRUDA. Bogotá, Colombia. Todos los derechos reservados.
        </div>
      </div>
    </footer>
  );
};
