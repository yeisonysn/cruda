import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, Sparkles, Layers, ShieldCheck, Box } from 'lucide-react';
import { CatalogProduct } from '../data/catalogData';

interface CatalogScrollShowcaseProps {
  featuredProducts: CatalogProduct[];
  onSelectProduct: (product: CatalogProduct) => void;
  children: React.ReactNode;
}

const SCROLL_STAGES = [
  {
    index: '01',
    eyebrow: 'Geometría Escultórica',
    title: 'Proporción pura en cada arista',
    description:
      'Biselados a 45°, facetas octogonales y monolitos vaciados en matrices de alta precisión con tolerancia de ±0.4 mm.',
    metricLabel: 'Escalas S · M · L',
    metricValue: 'Ø 18 – 52 cm',
    icon: Box,
  },
  {
    index: '02',
    eyebrow: 'Ingeniería Mineral UHPC',
    title: 'Resistencia cuatro veces superior',
    description:
      'Concreto de ultra alto desempeño reforzado con fibra AR-Glass, pigmentación mineral en masa y sellado nanométrico hidrófugo.',
    metricLabel: 'Compresión certificada',
    metricValue: '> 65 MPa',
    icon: ShieldCheck,
  },
  {
    index: '03',
    eyebrow: 'Catálogo Permanente & STL',
    title: 'Descubre toda la colección CRUDA',
    description:
      'Elige escala, acabado mineral y visualiza cada pieza en 3D interactivo antes de ordenar con envío asegurado a toda Colombia.',
    metricLabel: 'Personalización',
    metricValue: '6 Acabados + STL',
    icon: Layers,
  },
];

function clamp(val: number, min: number, max: number) {
  return Math.min(max, Math.max(min, val));
}

export const CatalogScrollShowcase: React.FC<CatalogScrollShowcaseProps> = ({
  featuredProducts,
  onSelectProduct,
  children,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) {
      setProgress(1);
      return;
    }

    let rafId = 0;

    const updateProgress = () => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = el.offsetHeight - window.innerHeight;
      if (totalScrollable <= 0) {
        setProgress(1);
        return;
      }
      const scrolled = -rect.top;
      const next = clamp(scrolled / totalScrollable, 0, 1);
      setProgress(next);
    };

    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [prefersReducedMotion]);

  const scrollToCatalogGrid = () => {
    gridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Curva de aumento progresivo al bajar (estilo Santa Cruz Bicycles)
  // Escala visual desde 0.68x hasta 1.42x conforme avanza el scroll
  const imageScale = prefersReducedMotion ? 1.12 : 0.68 + progress * 0.74;
  // Expansión del marco contenedor de 72% a 100%
  const frameWidthPct = prefersReducedMotion ? 100 : 76 + progress * 24;
  const frameRadiusPx = prefersReducedMotion ? 0 : Math.max(0, Math.round((1 - progress * 1.4) * 14));
  // Parallax de la tipografía monumental trasera
  const watermarkY = prefersReducedMotion ? 0 : (progress - 0.5) * -90;
  const watermarkOpacity = prefersReducedMotion ? 0.06 : clamp(0.14 - progress * 0.1, 0.03, 0.14);
  // Progreso de revelación del resto del catálogo al cierre de la animación
  const revealRatio = prefersReducedMotion ? 1 : clamp((progress - 0.72) / 0.28, 0, 1);
  // Etapa activa (0, 1, 2)
  const activeStageIndex = progress < 0.34 ? 0 : progress < 0.68 ? 1 : 2;
  const activeStage = SCROLL_STAGES[activeStageIndex];
  const ActiveIcon = activeStage.icon;
  const zoomReadout = (1 + progress * 1.1).toFixed(2);

  // Producto destacado según etapa del scroll
  const highlightedProduct = featuredProducts[activeStageIndex] || featuredProducts[0];

  return (
    <section id="coleccion" className="relative bg-[#111313] text-[#F1F0EB] border-t border-[#292B2B]">
      {/* ═══════════════════════════════════════════════════════════════════════
          SIMULACIÓN CINEMATOGRÁFICA DE ENTRADA AL CATÁLOGO (SCROLL-ZOOM)
          Al bajar, la pieza central va aumentando progresivamente hasta revelar
          el catálogo completo al final de la animación.
         ═══════════════════════════════════════════════════════════════════════ */}
      {!prefersReducedMotion && (
        <div
          ref={trackRef}
          className="relative h-[260vh] sm:h-[290vh] w-full"
          aria-label="Presentación interactiva del catálogo CRUDA"
        >
          <div className="sticky top-0 h-screen w-full overflow-hidden flex flex-col justify-between bg-[#0E1011]">
            {/* Cuadrícula arquitectónica sutil */}
            <div className="absolute inset-0 arch-grid-lines opacity-20 pointer-events-none" aria-hidden="true" />

            {/* Tipografía monumental en parallax */}
            <div
              className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden"
              style={{
                transform: `translate3d(0, ${watermarkY}px, 0)`,
                opacity: watermarkOpacity,
              }}
              aria-hidden="true"
            >
              <span className="font-serif text-[18vw] tracking-[0.18em] uppercase text-[#F1F0EB] whitespace-nowrap leading-none">
                CATÁLOGO
              </span>
            </div>

            {/* Barra superior de telemetría de scroll */}
            <div className="relative z-20 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#181B1C]/90 border border-[#2E3335] text-[#B6A17E] font-mono text-[10px] uppercase tracking-[0.2em]">
                  <Sparkles className="w-3 h-3" />
                  <span>Colección CRUDA</span>
                </span>
                <span className="hidden sm:inline-block font-mono text-[11px] text-[#A7A7A2] tracking-wider">
                  ZOOM {zoomReadout}× · FASE {activeStage.index}/03
                </span>
              </div>

              <button
                type="button"
                onClick={scrollToCatalogGrid}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#181B1C]/85 hover:bg-[#B6A17E] text-[#F1F0EB] hover:text-[#111313] border border-[#2E3335] font-mono text-[10px] uppercase tracking-widest transition-colors backdrop-blur-sm"
              >
                <span>Ir al catálogo</span>
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>

            {/* Escenario central que aumenta progresivamente con el scroll */}
            <div className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-4">
              <div
                className="relative h-[56vh] sm:h-[64vh] max-h-[620px] overflow-hidden border border-[#2E3335]/80 bg-[#151819] shadow-[0_32px_90px_rgba(0,0,0,0.65)] will-change-transform"
                style={{
                  width: `${frameWidthPct}%`,
                  maxWidth: '1280px',
                  borderRadius: `${frameRadiusPx}px`,
                }}
              >
                {/* Imagen principal de la colección haciendo zoom progresivo */}
                <img
                  src="/hero-materas.jpg"
                  alt="Colección arquitectónica de materas en concreto UHPC CRUDA"
                  className="w-full h-full object-cover object-center will-change-transform select-none"
                  style={{
                    transform: `scale(${imageScale.toFixed(4)})`,
                    transformOrigin: '58% 52%',
                  }}
                />

                {/* Viñeta oscura para mantener legibilidad editorial */}
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#0E1011]/90 via-[#0E1011]/25 to-[#0E1011]/40 pointer-events-none"
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-r from-[#0E1011]/85 via-transparent to-transparent pointer-events-none"
                  aria-hidden="true"
                />

                {/* Tarjeta narrativa sincronizada con la fase del zoom */}
                <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8 lg:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                  <div className="max-w-xl space-y-2.5">
                    <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#B6A17E]">
                      <ActiveIcon className="w-3.5 h-3.5" />
                      <span>
                        {activeStage.index} · {activeStage.eyebrow}
                      </span>
                    </div>
                    <h2 className="font-serif text-2xl sm:text-4xl lg:text-[42px] leading-[1.08] text-white">
                      {activeStage.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#D5DFE5] font-light leading-relaxed max-w-lg">
                      {activeStage.description}
                    </p>
                  </div>

                  {/* Ficha rápida de pieza destacada + métrica */}
                  <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-3">
                    <div className="px-4 py-3 bg-[#111313]/85 backdrop-blur-md border border-[#2E3335] min-w-[150px]">
                      <span className="block font-mono text-[9px] uppercase tracking-widest text-[#A7A7A2]">
                        {activeStage.metricLabel}
                      </span>
                      <span className="block font-serif text-lg sm:text-xl text-[#B6A17E] mt-0.5">
                        {activeStage.metricValue}
                      </span>
                    </div>

                    {highlightedProduct && (
                      <button
                        type="button"
                        onClick={() => onSelectProduct(highlightedProduct)}
                        className="text-left px-4 py-3 bg-[#181B1C]/90 hover:bg-[#B6A17E] text-[#F1F0EB] hover:text-[#111313] backdrop-blur-md border border-[#B6A17E]/50 transition-colors min-w-[195px] group"
                      >
                        <span className="block font-mono text-[9px] uppercase tracking-widest opacity-75">
                          Pieza destacada · {highlightedProduct.reference}
                        </span>
                        <span className="block font-serif text-sm sm:text-base font-semibold mt-0.5 truncate">
                          {highlightedProduct.name}
                        </span>
                        <span className="block font-mono text-[10px] mt-1 opacity-85">
                          ${highlightedProduct.basePriceCop.toLocaleString('es-CO')} COP →
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Barra inferior de progreso de animación y aviso de continuación */}
            <div className="relative z-20 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-6 space-y-3">
              {/* Indicadores de 3 fases */}
              <div className="grid grid-cols-3 gap-2 sm:gap-4">
                {SCROLL_STAGES.map((stage, idx) => {
                  const stageStart = idx / 3;
                  const stageFill = clamp((progress - stageStart) * 3, 0, 1);
                  const isActive = idx === activeStageIndex;
                  return (
                    <div key={stage.index} className="space-y-1.5">
                      <div className="h-[2px] w-full bg-[#292B2B] overflow-hidden">
                        <div
                          className="h-full bg-[#B6A17E] transition-none"
                          style={{ width: `${Math.round(stageFill * 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between font-mono text-[9px] sm:text-[10px] uppercase tracking-wider">
                        <span className={isActive ? 'text-[#F1F0EB]' : 'text-[#6F7272]'}>
                          {stage.index}. {stage.eyebrow}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-center">
                <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#A7A7A2] flex items-center gap-2">
                  <span>
                    {progress < 0.92
                      ? 'Desplaza hacia abajo para acercar y descubrir el catálogo'
                      : 'Mostrando catálogo completo'}
                  </span>
                  <ArrowDown className="w-3 h-3 text-[#B6A17E] animate-bounce" />
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          RESTO DEL CATÁLOGO (Se revela limpiamente al finalizar la animación)
         ═══════════════════════════════════════════════════════════════════════ */}
      <div
        ref={gridRef}
        id="catalogo-grid"
        className="relative z-10 py-20 bg-[#111313] border-t border-[#292B2B] transition-opacity duration-500"
        style={{
          opacity: prefersReducedMotion ? 1 : 0.35 + revealRatio * 0.65,
          transform: prefersReducedMotion
            ? 'none'
            : `translate3d(0, ${Math.round((1 - revealRatio) * 28)}px, 0)`,
        }}
      >
        {children}
      </div>
    </section>
  );
};
