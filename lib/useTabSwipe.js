'use client';
// Navegar entre los apartados deslizando el dedo sobre la barra inferior.
import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

// Orden de los apartados en la barra, de izquierda a derecha
export const TABS = ['/menu', '/galeria', '/chats', '/calendario', '/configuracion'];

// current: la ruta del apartado actual. Devuelve las propiedades para poner en el <nav>.
export function useTabSwipe(current) {
  const router = useRouter();
  const start = useRef(null);
  const index = TABS.indexOf(current);

  // Precargar las pestañas vecinas para que el cambio no tenga delay
  useEffect(() => {
    const prev = TABS[index - 1];
    const next = TABS[index + 1];
    if (prev) router.prefetch(prev);
    if (next) router.prefetch(next);
  }, [index, router]);

  return {
    onTouchStart: (e) => {
      const t = e.touches[0];
      start.current = { x: t.clientX, y: t.clientY };
    },
    onTouchEnd: (e) => {
      if (!start.current) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - start.current.x;
      const dy = t.clientY - start.current.y;
      start.current = null;

      // Tiene que ser un deslizamiento bien horizontal (no un toque ni un gesto vertical)
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;

      // Hacia la izquierda: el apartado de la derecha. Hacia la derecha: el de la izquierda.
      const goingNext = dx < 0;
      const next = TABS[index + (goingNext ? 1 : -1)];
      if (!next) return;

      if (typeof window !== 'undefined') {
        sessionStorage.setItem('tecito_tab_dir', goingNext ? 'next' : 'prev');
      }
      router.push(next);
    },
  };
}