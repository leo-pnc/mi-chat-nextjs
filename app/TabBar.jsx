"use client";
// Barra inferior con los cinco apartados. Se puede deslizar el dedo sobre ella
// para pasar de un apartado al siguiente.
import { useRouter } from "next/navigation";
import { Home, Image as ImageIcon, MessageCircle, CalendarDays, Settings } from "lucide-react";
import { useTabSwipe } from "@/lib/useTabSwipe";

const ITEMS = [
  { path: "/menu", label: "Inicio", Icon: Home },
  { path: "/galeria", label: "Fotos", Icon: ImageIcon },
  { path: "/chats", label: "Chat", Icon: MessageCircle },
  { path: "/calendario", label: "Agenda", Icon: CalendarDays },
  { path: "/configuracion", label: "Ajustes", Icon: Settings },
];

export default function TabBar({ active }) {
  const router = useRouter();
  const swipeProps = useTabSwipe(active);

  return (
    <nav
      {...swipeProps}
      className="fixed bottom-0 left-0 w-full bg-[#121212]/95 backdrop-blur-md border-t border-zinc-800/80 px-6 py-3 flex justify-between items-center z-40 pb-safe"
    >
      {ITEMS.map(({ path, label, Icon }) => {
        const isActive = path === active;
        return (
          <button
            key={path}
            onClick={() => !isActive && router.push(path)}
            className={`flex flex-col items-center gap-1 transition-colors ${isActive ? "text-[#F2879D]" : "text-zinc-500 hover:text-[#F4D1D1]"}`}
          >
            <Icon size={20} />
            <span className="text-[9px] font-medium">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
