"use client";
import { useState, useEffect, useCallback } from "react";
import { Send, Inbox, Check } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { useSettings } from "@/lib/useSettings";
import { Shell, Section, Row } from "../ui";

export default function CreadorPage() {
  const s = useSettings();
  const [suggestion, setSuggestion] = useState("");
  const [sending, setSending] = useState(false);
  const [received, setReceived] = useState([]);

  const { isCreator } = s;

  // Pedidos recibidos (solo los ve el programador)
  const loadReceived = useCallback(async () => {
    const { data } = await supabase.from("suggestions").select("*").order("created_at", { ascending: false }).limit(20);
    setReceived(data || []);
  }, []);

  useEffect(() => {
    if (isCreator) loadReceived();
  }, [isCreator, loadReceived]);

  if (s.loading) return null;
  const { router, currentUser, flash } = s;

  async function sendSuggestion() {
    const text = suggestion.trim();
    if (!text || sending) return;
    setSending(true);
    const { error } = await supabase.from("suggestions").insert({ from_user: currentUser, text });
    setSending(false);
    if (error) {
      console.error("Error enviando sugerencia:", error.message);
      flash("No se pudo enviar");
      return;
    }
    setSuggestion("");
    flash("¡Enviado! ✨");
    if (isCreator) loadReceived();
  }

  async function toggleDone(item) {
    setReceived((prev) => prev.map((x) => (x.id === item.id ? { ...x, done: !x.done } : x)));
    await supabase.from("suggestions").update({ done: !item.done }).eq("id", item.id);
  }

  return (
    <Shell title="Buzón de deseos" subtitle="El rincón del creador" onBack={() => router.push("/configuracion")} toast={s.toast}>
      <Section>
        <Row title="Pedile una función nueva" desc="Tu idea le llega directo al programador." stacked>
          <textarea
            value={suggestion}
            onChange={(e) => setSuggestion(e.target.value)}
            maxLength={500}
            rows={4}
            placeholder="Me encantaría que la app pudiera..."
            className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#F2879D] transition-colors resize-none"
          />
          <button
            onClick={sendSuggestion}
            disabled={!suggestion.trim() || sending}
            className="mt-3 w-full bg-[#F2879D] text-[#1a0d10] font-semibold rounded-xl py-3 text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-40"
          >
            {sending ? "Enviando..." : <>Enviar idea <Send size={15} /></>}
          </button>
        </Row>
      </Section>

      {isCreator && (
        <Section icon={Inbox} title="Pedidos recibidos">
          <div className="py-4">
            {received.length === 0 ? (
              <p className="text-[11px] text-zinc-500">Todavía no llegó ninguno.</p>
            ) : (
              <div className="space-y-2">
                {received.map((item) => (
                  <div key={item.id} className="bg-[#121212] border border-zinc-800 rounded-xl p-3 flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <p className={`text-xs leading-snug break-words ${item.done ? "text-zinc-500 line-through" : "text-zinc-200"}`}>{item.text}</p>
                      <p className="text-[10px] text-zinc-600 mt-1">
                        {item.from_user} · {new Date(item.created_at).toLocaleDateString("es-AR", { day: "numeric", month: "short" })}
                      </p>
                    </div>
                    <button
                      onClick={() => toggleDone(item)}
                      aria-label="Marcar como hecho"
                      className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 border transition-colors ${item.done ? "bg-[#F2879D] border-transparent text-[#1a0d10]" : "border-zinc-700 text-zinc-500"}`}
                    >
                      <Check size={14} strokeWidth={3} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Section>
      )}
    </Shell>
  );
}
