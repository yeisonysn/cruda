import { useCallback, useEffect, useRef, useState } from 'react';

export function usarToast(duracionMs = 3500) {
  const [mensajeToast, setMensajeToast] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrarToast = useCallback(
    (mensaje: string) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setMensajeToast(mensaje);
      timerRef.current = setTimeout(() => {
        setMensajeToast(null);
        timerRef.current = null;
      }, duracionMs);
    },
    [duracionMs]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { mensajeToast, mostrarToast };
}
