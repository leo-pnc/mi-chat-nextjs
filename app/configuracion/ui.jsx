"use client";
// Piezas visuales compartidas por todas las pantallas de Configuración.
import { ArrowLeft, Heart, ChevronRight } from "lucide-react";
import { Dancing_Script } from "next/font/google";

export const dancingFont = Dancing_Script({ subsets: ["latin"], weight: ["400", "600"] });

// Marco de cada pantalla: encabezado con flecha de volver, título y aviso flotante
export function Shell({ title, subtitle, onBack, toast, children }) {
  return (
    <div className="bg-[#121212] text-zinc-200 font-sans h-screen flex flex-col overflow-hidden relative">
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-[#2a2a2c] border border-zinc-700 text-zinc-100 text-xs font-medium px-4 py-2 rounded-full shadow-lg photo-fade">
          {toast}
        </div>
      )}

      <header className="px-5 pt-12 pb-4 bg-gradient-to-b from-[#2A1B1B] to-[#121212] flex-shrink-0 z-20">
        <div className="flex items-center gap-3">
          <button onClick={onBack} aria-label="Volver" className="text-zinc-200 active:scale-90 transition-transform">
            <ArrowLeft size={26} />
          </button>
          <div className="flex items-center min-w-0">
            <h1 className={`text-[36px] text-white leading-none truncate ${dancingFont.className}`}>{title}</h1>
            <Heart size={22} className="text-[#F2879D] ml-2 mt-1 flex-shrink-0" />
          </div>
        </div>
        {subtitle && <p className="text-xs text-zinc-400 font-light mt-2 ml-9">{subtitle}</p>}
      </header>

      <main className="px-5 flex-1 overflow-y-auto pb-16 pt-2 custom-scrollbar">{children}</main>
    </div>
  );
}

export function Section({ icon: Icon, title, children }) {
  return (
    <section className="mb-6">
      {title && (
        <h2 className="text-[11px] tracking-widest uppercase text-zinc-500 font-semibold mb-3 px-1 flex items-center gap-2">
          {Icon && <Icon size={14} className="text-[#F2879D]" />} {title}
        </h2>
      )}
      <div className="bg-[#1C1C1E] border border-zinc-800/80 rounded-3xl px-4 divide-y divide-zinc-800/70">
        {children}
      </div>
    </section>
  );
}

export function Row({ title, desc, children, stacked = false }) {
  return (
    <div className={stacked ? "py-4" : "py-3.5 flex items-center justify-between gap-4"}>
      <div className={stacked ? "mb-3" : "min-w-0"}>
        <p className="text-sm font-medium text-zinc-100">{title}</p>
        {desc && <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">{desc}</p>}
      </div>
      {children}
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full p-1 flex-shrink-0 transition-colors duration-300 ${checked ? "bg-[#F2879D]" : "bg-zinc-700"}`}
    >
      <span className={`block w-4 h-4 bg-white rounded-full shadow transition-transform duration-300 ${checked ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

// Entrada del menú principal de Configuración
export function MenuItem({ icon: Icon, title, desc, onClick }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-4 py-4 text-left active:bg-zinc-800/40 transition-colors"
    >
      <span className="w-11 h-11 rounded-2xl bg-[#F2879D]/15 text-[#F2879D] flex items-center justify-center flex-shrink-0">
        <Icon size={20} />
      </span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-medium text-zinc-100">{title}</span>
        <span className="block text-[11px] text-zinc-500 mt-0.5 leading-snug">{desc}</span>
      </span>
      <ChevronRight size={18} className="text-zinc-600 flex-shrink-0" />
    </button>
  );
}

// Ventana que sube desde abajo (confirmaciones)
export function Sheet({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center photo-fade" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70" />
      <div
        className="relative w-full max-w-[480px] bg-[#1C1C1E] border-t border-zinc-800 rounded-t-[32px] px-6 pt-3 pb-8 photo-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 rounded-full bg-zinc-700 mx-auto mb-5" />
        {children}
      </div>
    </div>
  );
}
