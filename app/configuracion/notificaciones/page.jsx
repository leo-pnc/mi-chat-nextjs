"use client";
import { useState, useEffect } from "react";
import { enablePushNotifications } from "@/lib/push";
import { useSettings } from "@/lib/useSettings";
import { Shell, Section, Row, Toggle } from "../ui";

export default function NotificacionesPage() {
  const s = useSettings();
  const [pushPermission, setPushPermission] = useState("default");

  useEffect(() => {
    if (typeof Notification !== "undefined") setPushPermission(Notification.permission);
  }, []);

  if (s.loading) return null;
  const { router, form, save, currentUser } = s;

  async function activatePush() {
    await enablePushNotifications(currentUser);
    if (typeof Notification !== "undefined") setPushPermission(Notification.permission);
  }

  return (
    <Shell title="Notificaciones" subtitle="Qué avisos querés recibir" onBack={() => router.push("/configuracion")} toast={s.toast}>
      <Section title="Planes y citas">
        <Row title="Nuevo plan agendado" desc="Te avisamos cuando tu pareja agenda algo.">
          <Toggle checked={form.notif_plans} onChange={(v) => save({ notif_plans: v })} label="Aviso de nuevo plan" />
        </Row>
        <Row title="Recordatorio 24 hs antes" desc="Un aviso el día anterior a cada plan.">
          <Toggle checked={form.notif_reminders} onChange={(v) => save({ notif_reminders: v })} label="Recordatorio de planes" />
        </Row>
      </Section>

      <Section title="Radar de humor">
        <Row title="Cambios de ánimo" desc="Te avisamos cuando tu pareja cambia su estado de ánimo.">
          <Toggle checked={form.notif_mood} onChange={(v) => save({ notif_mood: v })} label="Radar de humor" />
        </Row>
      </Section>

      <Section title="Chat">
        <Row title="Sonido de mensajes" desc="Apagalo para recibir los avisos del chat en silencio.">
          <Toggle checked={form.chat_sound} onChange={(v) => save({ chat_sound: v })} label="Sonido de mensajes" />
        </Row>
      </Section>

      {pushPermission !== "granted" && (
        <Section title="Este dispositivo">
          <Row
            title="Avisos en este dispositivo"
            desc={pushPermission === "denied" ? "Están bloqueados en el navegador: activalos desde sus ajustes." : "Todavía no están activados."}
          >
            {pushPermission !== "denied" && (
              <button onClick={activatePush} className="px-3.5 py-2 rounded-full text-xs font-semibold bg-[#F2879D] text-[#1a0d10] active:scale-95 transition-transform flex-shrink-0">
                Activar
              </button>
            )}
          </Row>
        </Section>
      )}
    </Shell>
  );
}
