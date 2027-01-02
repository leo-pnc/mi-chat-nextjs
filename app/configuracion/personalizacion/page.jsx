"use client";
import { useRef } from "react";
import { Check, Image as ImageIcon } from "lucide-react";
import { useSettings } from "@/lib/useSettings";
import { ACCENTS, applyAccent } from "@/lib/profiles";
import { Shell, Section, Row } from "../ui";

export default function PersonalizacionPage() {
  const s = useSettings();
  const bgInputRef = useRef(null);
  if (s.loading) return null;

  const { router, form, save, chatBgUrl, uploadingBg, onPickImage, removeChatBg } = s;

  return (
    <Shell title="Personalización" subtitle="El estilo de Tecito" onBack={() => router.push("/configuracion")} toast={s.toast}>
      <input ref={bgInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => onPickImage(e, "bg")} />

      <Section title="Color de acento">
        <Row title="Elegí tu color" desc="Tiñe los botones y detalles de la app." stacked>
          <div className="flex gap-3">
            {ACCENTS.map((a) => {
              const active = form.accent.toLowerCase() === a.color.toLowerCase();
              return (
                <button
                  key={a.key}
                  onClick={() => {
                    applyAccent(a.color);
                    save({ accent: a.color });
                  }}
                  aria-label={a.name}
                  className="flex flex-col items-center gap-1.5 active:scale-90 transition-transform"
                >
                  <span
                    className="w-10 h-10 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: a.color, boxShadow: active ? `0 0 0 2px #1C1C1E, 0 0 0 4px ${a.color}` : "none" }}
                  >
                    {active && <Check size={18} className="text-[#1a0d10]" strokeWidth={3} />}
                  </span>
                  <span className="text-[10px] text-zinc-400">{a.name}</span>
                </button>
              );
            })}
          </div>
        </Row>
      </Section>

      <Section title="Chat">
        <Row title="Fondo del chat" desc="Una foto de ustedes, difuminada detrás de los mensajes." stacked>
          <div className="flex items-center gap-3">
            <div className="relative w-20 h-28 rounded-2xl overflow-hidden bg-[#121212] border border-zinc-800 flex-shrink-0">
              {chatBgUrl ? (
                <img src={chatBgUrl} alt="" className="absolute inset-0 w-full h-full object-cover" style={{ filter: "blur(4px) brightness(0.6)" }} />
              ) : (
                <div className="absolute inset-0 flex items-center justify-center text-zinc-600">
                  <ImageIcon size={22} />
                </div>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => bgInputRef.current?.click()}
                disabled={uploadingBg}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#F2879D] text-[#1a0d10] active:scale-95 transition-transform disabled:opacity-60"
              >
                {uploadingBg ? "Subiendo..." : "Elegir foto"}
              </button>
              {form.chat_bg_path && (
                <button onClick={removeChatBg} className="px-4 py-2.5 rounded-xl text-xs font-medium border border-zinc-700 text-zinc-300 active:scale-95 transition-transform">
                  Quitar fondo
                </button>
              )}
            </div>
          </div>
        </Row>
      </Section>
    </Shell>
  );
}
