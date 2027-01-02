"use client";
import { User, Heart, Bell, Palette, Lightbulb, Lock, Sparkles } from "lucide-react";
import { useSettings } from "@/lib/useSettings";
import { CREATOR_NAME, APP_VERSION } from "@/lib/profiles";
import { Shell, Section, MenuItem, dancingFont } from "./ui";
import TabBar from "../TabBar";

export default function ConfiguracionPage() {
  const s = useSettings();
  if (s.loading) return null;

  const { router, partnerName, nameOf, avatarOf, connectedSince } = s;
  const go = (path) => () => router.push(`/configuracion/${path}`);

  return (
    <Shell
      title="Configuración"
      subtitle="Hacé la app a tu manera"
      onBack={() => router.push("/menu")}
      toast={s.toast}
    >
      {/* CON QUIÉN ESTOY CONECTADO/A */}
      <button
        onClick={go("vinculo")}
        className="w-full mb-6 bg-[#1C1C1E] border border-zinc-800/80 rounded-3xl p-4 flex items-center gap-4 text-left active:scale-[0.98] transition-transform"
      >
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
      </button>

      <Section>
        <MenuItem icon={User} title="Mi perfil" desc="Tu foto, tus apodos y tus estados de ánimo" onClick={go("perfil")} />
        <MenuItem icon={Heart} title="Nuestro vínculo" desc="Aniversario, contador, modo sorpresa y tu conexión" onClick={go("vinculo")} />
        <MenuItem icon={Bell} title="Notificaciones" desc="Planes, recordatorios, radar de humor y sonido" onClick={go("notificaciones")} />
        <MenuItem icon={Palette} title="Personalización" desc="Color de acento y fondo del chat" onClick={go("personalizacion")} />
        <MenuItem icon={Lightbulb} title="Buzón de deseos" desc="Pedile una función nueva al programador" onClick={go("creador")} />
        <MenuItem icon={Lock} title="Mi cuenta" desc="Cerrar sesión o eliminar tu cuenta" onClick={go("cuenta")} />
      </Section>

      <div className="text-center mt-8 mb-2">
        <p className="text-[11px] text-zinc-500 flex items-center justify-center gap-1.5">
          {APP_VERSION} <Sparkles size={10} className="text-[#F2879D]" />
        </p>
        <p className="text-[10px] text-zinc-600 mt-1">
          Hecho con ♡ por {CREATOR_NAME} · © {new Date().getFullYear()} Todos los derechos reservados
        </p>
      </div>

      <TabBar active="/configuracion" />
    </Shell>
  );
}
