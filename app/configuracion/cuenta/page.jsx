"use client";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { supabase } from "@/lib/supabaseClient";
import { setKnownPartner } from "@/lib/config";
import { useSettings } from "@/lib/useSettings";
import { removeCoupleFiles, unsubscribeThisDevice } from "@/lib/accountActions";
import { clearIdentityCache } from "@/lib/identity";
import { Shell, Section, Row, Sheet, dancingFont } from "../ui";

export default function CuentaPage() {
  const s = useSettings();
  const [showDelete, setShowDelete] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [deleting, setDeleting] = useState(false);
  if (s.loading) return null;

  const { router, email, userId, flash, partnerName, nameOf } = s;

  // Cerrar sesión: este dispositivo deja de recibir avisos
  async function handleLogout() {
    if (!window.confirm("¿Querés cerrar sesión?")) return;
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = await reg?.pushManager.getSubscription();
        if (sub) {
          await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
          await sub.unsubscribe();
        }
      }
    } catch (err) {
      console.error("No se pudo quitar la suscripción push:", err?.message || err);
    }
    clearIdentityCache();
    await supabase.auth.signOut();
    router.replace("/");
  }

  // Eliminar mi cuenta por completo (y la pareja con todo lo compartido)
  async function handleDeleteAccount() {
    if (deleting || deleteText.trim().toUpperCase() !== "ELIMINAR") return;
    setDeleting(true);
    try {
      await removeCoupleFiles(userId);
      const { error } = await supabase.rpc("delete_my_account");
      if (error) throw error;

      await unsubscribeThisDevice();
      setKnownPartner(null);
      clearIdentityCache();
      await supabase.auth.signOut({ scope: "local" });
      router.replace("/");
    } catch (err) {
      console.error("Error eliminando la cuenta:", err?.message || err);
      flash("No se pudo eliminar la cuenta. Probá de nuevo.");
      setDeleting(false);
    }
  }

  return (
    <Shell title="Mi cuenta" subtitle="Sesión y datos" onBack={() => router.push("/configuracion")} toast={s.toast}>
      <Section>
        <Row title="Sesión iniciada como" desc={email} />
      </Section>

      <button
        onClick={handleLogout}
        className="w-full bg-[#1C1C1E] border border-zinc-800/80 text-red-400 rounded-2xl py-3.5 text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
      >
        <LogOut size={16} /> Cerrar sesión
      </button>

      <div className="mt-10">
        <p className="text-[11px] uppercase tracking-widest text-zinc-500 font-semibold mb-3 px-1">Zona de cuidado</p>
        <button
          onClick={() => {
            setDeleteText("");
            setShowDelete(true);
          }}
          className="w-full text-red-400 rounded-2xl py-3.5 text-sm font-medium border border-red-500/20 bg-red-500/5 active:scale-[0.98] transition-transform"
        >
          Eliminar mi cuenta
        </button>
        <p className="text-[11px] text-zinc-600 text-center mt-2 px-4">
          Borra tu usuario de la base de datos y todo lo que compartís con tu pareja.
        </p>
      </div>

      <Sheet open={showDelete} onClose={() => !deleting && setShowDelete(false)}>
        <h3 className={`text-2xl text-white mb-2 ${dancingFont.className}`}>¿Eliminar tu cuenta?</h3>
        <p className="text-sm text-zinc-300 leading-relaxed">
          Tu usuario se borra por completo de la base de datos y se cierra tu sesión.
        </p>
        <p className="text-xs text-red-300 mt-3 leading-relaxed bg-red-500/10 border border-red-500/20 rounded-xl p-3">
          También se borran para siempre, para los dos, los mensajes, fotos, planes y estados que compartieron con {nameOf(partnerName)}, y él/ella queda sin pareja. No se puede deshacer.
        </p>
        <p className="text-xs text-zinc-400 mt-4 mb-2">Para confirmar, escribí <span className="font-semibold text-white">ELIMINAR</span>:</p>
        <input
          type="text"
          value={deleteText}
          onChange={(e) => setDeleteText(e.target.value)}
          disabled={deleting}
          autoCapitalize="characters"
          className="w-full bg-[#121212] border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-red-400 transition-colors"
        />
        <div className="flex gap-3 mt-6">
          <button
            onClick={() => setShowDelete(false)}
            disabled={deleting}
            className="flex-1 py-3.5 rounded-2xl border border-zinc-700 text-sm font-medium text-zinc-200 active:scale-95 transition-transform disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleDeleteAccount}
            disabled={deleting || deleteText.trim().toUpperCase() !== "ELIMINAR"}
            className="flex-1 py-3.5 rounded-2xl bg-red-500 text-white text-sm font-semibold active:scale-95 transition-transform disabled:opacity-40"
          >
            {deleting ? "Eliminando..." : "Eliminar mi cuenta"}
          </button>
        </div>
      </Sheet>
    </Shell>
  );
}
