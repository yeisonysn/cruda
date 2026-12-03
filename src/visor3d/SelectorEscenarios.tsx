import React from 'react';
import { Image as ImageIcon, Plus } from 'lucide-react';
import { ESCENARIOS_ESTUDIO } from '../utilidades/escenarios';

interface PropiedadesSelectorEscenarios {
  escenarioSeleccionadoId: string;
  alSeleccionarEscenario: (id: string) => void;
  alSubirFotoPropia: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export const SelectorEscenarios: React.FC<PropiedadesSelectorEscenarios> = ({
  escenarioSeleccionadoId,
  alSeleccionarEscenario,
  alSubirFotoPropia,
}) => {
  return (
    <div className="mt-6 w-full">
      <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-[#C4CFD6] mb-3">
        <ImageIcon className="w-3.5 h-3.5 text-[#D95D24]" />
        <span>Selecciona un escenario de fondo para contrastar la matera:</span>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {ESCENARIOS_ESTUDIO.map((escenario) => {
          const activo = escenarioSeleccionadoId === escenario.id;
          return (
            <button
              key={escenario.id}
              type="button"
              onClick={() => alSeleccionarEscenario(escenario.id)}
              className={`group relative flex items-center gap-2.5 p-1.5 pr-3.5 rounded-lg border backdrop-blur-md transition-all text-left ${
                activo
                  ? 'border-[#D95D24] bg-[#11161A]/90 ring-2 ring-[#D95D24]/40 shadow-lg scale-[1.02]'
                  : 'border-white/20 bg-[#11161A]/65 hover:border-white/50 hover:bg-[#11161A]/85'
              }`}
            >
              <img
                src={escenario.imageUrl}
                alt={escenario.name}
                className="w-12 h-9 object-cover rounded border border-white/15 shrink-0"
              />
              <div>
                <span className="block font-mono text-[11px] font-semibold text-white leading-tight">
                  {escenario.name}
                </span>
                <span className="block font-sans text-[10px] text-[#A8B8C2] leading-tight">
                  {escenario.subtitle}
                </span>
              </div>
            </button>
          );
        })}

        <label
          title="Sube una foto de tu sala o terraza para probar la matera"
          className={`cursor-pointer flex items-center gap-2 px-3.5 py-2.5 rounded-lg border backdrop-blur-md transition-all ${
            escenarioSeleccionadoId === 'custom'
              ? 'border-[#D95D24] bg-[#11161A]/90 ring-2 ring-[#D95D24]/40 text-white'
              : 'border-white/20 bg-[#11161A]/65 hover:border-white/50 text-[#D5DFE5]'
          }`}
        >
          <input type="file" accept="image/*" onChange={alSubirFotoPropia} className="hidden" />
          <Plus className="w-4 h-4 text-[#D95D24]" />
          <div className="text-left">
            <span className="block font-mono text-[11px] font-semibold leading-tight">Tu Espacio</span>
            <span className="block font-sans text-[10px] text-[#A8B8C2] leading-tight">Subir foto</span>
          </div>
        </label>
      </div>
    </div>
  );
};
