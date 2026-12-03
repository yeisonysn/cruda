import { useEffect } from 'react';

export function usarZoomHero(
  seccionRef: React.RefObject<HTMLElement | null>,
  imagenRef: React.RefObject<HTMLImageElement | null>
): void {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;

    let rafId = 0;

    const actualizarZoom = () => {
      const seccion = seccionRef.current;
      const img = imagenRef.current;
      if (!seccion || !img) return;
      const rect = seccion.getBoundingClientRect();
      const alto = Math.max(seccion.offsetHeight, 1);
      const progreso = Math.min(1, Math.max(0, -rect.top / alto));
      const escala = 1 + progreso * 0.28;
      img.style.transform = `scale(${escala.toFixed(4)})`;
    };

    const alDesplazar = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(actualizarZoom);
    };

    actualizarZoom();
    window.addEventListener('scroll', alDesplazar, { passive: true });
    window.addEventListener('resize', alDesplazar, { passive: true });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', alDesplazar);
      window.removeEventListener('resize', alDesplazar);
    };
  }, [seccionRef, imagenRef]);
}
