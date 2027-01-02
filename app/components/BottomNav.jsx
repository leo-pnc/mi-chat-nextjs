'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Image as ImageIcon, MessageCircle, CalendarDays, Settings } from 'lucide-react';
import { TABS, useTabSwipe } from '@/lib/useTabSwipe';

const NAV_ITEMS = [
  { href: '/menu', label: 'Inicio', Icon: Home },
  { href: '/galeria', label: 'Fotos', Icon: ImageIcon },
  { href: '/chats', label: 'Chat', Icon: MessageCircle },
  { href: '/calendario', label: 'Agenda', Icon: CalendarDays },
  { href: '/configuracion', label: 'Ajustes', Icon: Settings },
];

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const swipeProps = useTabSwipe(pathname);

  // Precargar todas las pestañas de la barra una sola vez
  useEffect(() => {
    TABS.forEach((route) => router.prefetch(route));
  }, [router]);

  // Solo mostrar la barra en las 5 pantallas principales
  if (!TABS.includes(pathname)) return null;

  const currentIndex = TABS.indexOf(pathname);

  const handleNavigate = (href, targetIndex) => {
    if (href === pathname) return;
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('tecito_tab_dir', targetIndex > currentIndex ? 'next' : 'prev');
    }
    router.push(href);
  };

  return (
    <nav
      {...swipeProps}
      className="fixed bottom-0 left-0 w-full bg-[#121212]/95 backdrop-blur-md border-t border-zinc-800/80 px-6 py-3 flex justify-between items-center z-50 pb-safe"
    >
      {NAV_ITEMS.map(({ href, label, Icon }, idx) => {
        const isActive = pathname === href;
        return (
          <button
            key={href}
            onClick={() => handleNavigate(href, idx)}
            className={`flex flex-col items-center gap-1 transition-colors ${
              isActive ? 'text-[#F4D1D1]' : 'text-zinc-500 hover:text-[#F4D1D1]'
            }`}
          >
            <Icon size={20} />
            <span className="text-[9px] font-medium">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}