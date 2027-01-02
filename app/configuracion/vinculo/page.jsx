"use client";
import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { setKnownPartner } from "@/lib/config";
import { useSettings } from "@/lib/useSettings";
import { formatTogether } from "@/lib/profiles";
import { removeCoupleFiles, unsubscribeThisDevice } from "@/lib/accountActions";
import { Shell, Section, Row, Toggle, Sheet, dancingFont } from "../ui";

export default function VinculoPage() {
  const s = useSettings();
  const [showDissolve, setShowDissolve] = useState(false);
  const [dissolving, setDissolving] = useState(false);
  if (s.loading) return null;

  const { router, form, save, flash, partnerName, nameOf, avatarOf, connectedSince, anniversary, saveAnniversary, userId } = s;
  const together = formatTogether(anniversary, form.counter_format);

  // Eliminar la conexión con mi pareja: borra todo lo compartido y las dos personas vuelven al código
  async function handleDissolve() {
    if (dissolving) return;
    setDissolving(true);
    try {
      await removeCoupleFiles(userId);
      const { error } = await supabase.rpc("dissolve_couple");
      if (error) throw error;
      await unsubscribeThisDevice();
      setKnownPartner(null);
      router.replace("/sala-espera");
    } catch (err) {
      console.error("Error eliminando la conexión:", err?.message || err);
      flash("No se pudo eliminar. Probá de nuevo.");
      setDissolving(false);
    }
  }

  return (
    <Shell title="Nuestro vínculo" subtitle="Lo que comparten con tu pareja" onBack={() => router.push("/configuracion")} toast={s.toast}>
      <section className="mb-6">
        <div className="bg-[#1C1C1E] border border-zinc-800/80 rounded-3xl p-4 flex items-center gap-4">
          <img
            src={avatarOf(partnerName)}
            alt={partnerName}
            className="w-16 h-16 rounded-full object-cover border-2 border-[#F2879D] flex-shrink-0"
          />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-semibold">Conectado/a con</p>
            <p className={`text-2xl text-white leading-tight truncate ${dancingFont.className}`}>{nameOf(partnerName)}</p>
            {nameOf(partnerName) !== partnerName && <p className="text-[11px] text-zinc-500">{partnerName}</p>}
            {connectedSince && (
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Desde el {new Date(connectedSince).toLocaleDateString("es-AR", { day: "numeric", month: "long", year: "numeric" })}
              </p>
            )}
          </div>
        </div>
      </section>

      <Section title="Aniversario">
        <Row title="Fecha de aniversario" desc="Para corregirla si hubo un error." stacked>
          <input
            type="date"
            value={anniversary}
            max={new Date().toISOString().split("T")[0]}
            onChange={(e) => saveAnniversary(e.target.value)}
            className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#F2879D] [color-scheme:dark] transition-colors"
          />
        </Row>

        <Row title="Formato del contador" desc="Cómo ver el tiempo juntos en el inicio." stacked>
          <div className="bg-[#121212] border border-zinc-800 rounded-full p-1 flex">
            {[
              { key: "years_months", label: "Años y meses" },
              { key: "days", label: "Días totales" },
            ].map((o) => {
              const active = form.counter_format === o.key;
              return (
                <button
                  key={o.key}
                  onClick={() => save({ counter_format: o.key })}
                  className="flex-1 py-2 rounded-full text-xs font-medium transition-colors"
                  style={active ? { backgroundColor: "var(--accent)", color: "#1a0d10" } : { color: "#a1a1aa" }}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] text-zinc-500 mt-2.5 text-center">
            {together ? `Se vería así: ${together.main} ${together.sub}` : "Cargá la fecha de aniversario para verlo."}
          </p>
        </Row>
      </Section>

      <Section title="Planes">
        <Row title="Modo Sorpresa por defecto" desc="Todos los planes nuevos vienen con «Sorpresa» activada.">
          <Toggle checked={form.default_surprise} onChange={(v) => save({ default_surprise: v })} label="Modo Sorpresa por defecto" />
        </Row>
      </Section>

      <button
        onClick={() => setShowDissolve(true)}
        className="w-full text-sm text-red-400 py-3.5 rounded-2xl border border-red-500/20 bg-red-500/5 active:scale-[0.98] transition-transform"
      >
        Eliminar conexión con {nameOf(partnerName)}
      </button>
      <p className="text-[11px] text-zinc-600 text-center mt-2 px-4">
        Para conectarte con otra persona, primero tenés que eliminar esta conexión.
      </p>

      <Sheet open={showDissolve} onClose={() => !dissolving && setShowDissolve(false)}>
        <h3 className={`text-2xl text-white mb-2 ${dancingFont.className}`}>¿Eliminar la conexión?</h3>
        <p className="text-sm text-zinc-300 leading-relaxed">
          Vas a desconectarte de <span className="font-semibold text-white">{nameOf(partnerName)}</span>, y él/ella también se desconecta de vos.
        </p>
        <p className="text-xs text-red-300 mt-3 leading-relaxed bg-red-500/10 border border-red-500/20 rounded-xl p-3">
          Se borran para siempre, para los dos, los mensajes, las fotos, los planes y los estados que compartieron. No se puede deshacer.
        </p>
        <p className="text-xs text-zinc-500 mt-3">Después vas a volver a la pantalla del código para conectarte con otra persona.</p>
        <div className="flex gap-3 mt-6">
          <button
            onClick={() => setShowDissolve(false)}
            disabled={dissolving}
            className="flex-1 py-3.5 rounded-2xl border border-zinc-700 text-sm font-medium text-zinc-200 active:scale-95 transition-transform disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleDissolve}
            disabled={dissolving}
            className="flex-1 py-3.5 rounded-2xl bg-red-500 text-white text-sm font-semibold active:scale-95 transition-transform disabled:opacity-60"
          >
            {dissolving ? "Eliminando..." : "Sí, eliminar"}
          </button>
        </div>
      </Sheet>
    </Shell>
  );
}
