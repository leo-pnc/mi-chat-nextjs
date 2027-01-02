"use client";
import { useRef } from "react";
import { Camera, RotateCcw } from "lucide-react";
import { MOODS } from "@/lib/config";
import { useSettings } from "@/lib/useSettings";
import { Shell, Section, Row } from "../ui";

export default function PerfilPage() {
  const s = useSettings();
  const avatarInputRef = useRef(null);
  if (s.loading) return null;

  const { router, form, setForm, save, currentUser, partnerName, avatarOf, uploadingAvatar, onPickImage } = s;
  const partnerShown = form.partner_nickname.trim() || partnerName;

  function setMoodLabel(emoji, value) {
    setForm((f) => ({ ...f, mood_labels: { ...f.mood_labels, [emoji]: value } }));
  }

  function commitMoodLabels() {
    const clean = {};
    Object.entries(form.mood_labels).forEach(([k, v]) => {
      if (v && v.trim()) clean[k] = v.trim();
    });
    save({ mood_labels: clean });
  }

  return (
    <Shell title="Mi perfil" subtitle="Cómo te ve la app y cómo te ve tu pareja" onBack={() => router.push("/configuracion")} toast={s.toast}>
      <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => onPickImage(e, "avatar")} />

      <Section>
        <div className="py-5 flex items-center gap-4">
          <button
            onClick={() => avatarInputRef.current?.click()}
            disabled={uploadingAvatar}
            className="relative w-20 h-20 rounded-full overflow-hidden border-2 border-[#F2879D] flex-shrink-0 active:scale-95 transition-transform"
            aria-label="Cambiar foto de perfil"
          >
            <img src={avatarOf(currentUser)} alt="Tu foto" className="w-full h-full object-cover" />
            <span className="absolute inset-0 bg-black/45 flex items-center justify-center text-white">
              {uploadingAvatar ? <span className="text-[10px]">Subiendo...</span> : <Camera size={22} />}
            </span>
          </button>
          <div className="min-w-0">
            <p className="text-sm font-medium text-zinc-100">Tu foto de perfil</p>
            <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">
              Aparece en el calendario, en el inicio y en los chats de tu pareja.
            </p>
          </div>
        </div>
      </Section>

      <Section title="Apodos">
        <Row title="Cómo te llama la app" desc="Tu apodo, en vez de tu nombre real." stacked>
          <input
            type="text"
            value={form.my_nickname}
            maxLength={24}
            placeholder={currentUser}
            onChange={(e) => setForm((f) => ({ ...f, my_nickname: e.target.value }))}
            onBlur={() => save({ my_nickname: form.my_nickname.trim() || null })}
            className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F2879D] transition-colors"
          />
        </Row>

        <Row title="Cómo llamás a tu pareja" desc={`Así la app va a nombrar a ${partnerName}. Ej: «${partnerShown} agendó un plan».`} stacked>
          <input
            type="text"
            value={form.partner_nickname}
            maxLength={24}
            placeholder={partnerName}
            onChange={(e) => setForm((f) => ({ ...f, partner_nickname: e.target.value }))}
            onBlur={() => save({ partner_nickname: form.partner_nickname.trim() || null })}
            className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F2879D] transition-colors"
          />
        </Row>
      </Section>

      <Section title="Estados de ánimo">
        <Row title="Tus palabras" desc="Ponele tus propias palabras a cada estado. Tu pareja los ve así." stacked>
          <div className="space-y-2">
            {Object.keys(MOODS).map((emoji) => {
              const M = MOODS[emoji];
              return (
                <div key={emoji} className="flex items-center gap-3">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                    style={{ backgroundColor: `${M.color}22`, color: M.color }}
                  >
                    <M.Icon size={18} strokeWidth={2.2} />
                  </div>
                  <input
                    type="text"
                    value={form.mood_labels[emoji] || ""}
                    maxLength={30}
                    placeholder={M.text}
                    onChange={(e) => setMoodLabel(emoji, e.target.value)}
                    onBlur={commitMoodLabels}
                    className="flex-1 min-w-0 bg-[#121212] border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F2879D] transition-colors"
                  />
                </div>
              );
            })}
            {Object.values(form.mood_labels).some((v) => v && v.trim()) && (
              <button onClick={() => save({ mood_labels: {} })} className="text-[11px] text-zinc-400 flex items-center gap-1.5 pt-1 active:scale-95 transition-transform">
                <RotateCcw size={12} /> Restaurar los originales
              </button>
            )}
          </div>
        </Row>
      </Section>
    </Shell>
  );
}
