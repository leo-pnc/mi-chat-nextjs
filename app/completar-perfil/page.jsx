"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Heart, User, Calendar, CreditCard } from "lucide-react";
import { Dancing_Script } from "next/font/google";
import { supabase } from "@/lib/supabaseClient";
import { ensureUserIdentity, clearIdentityCache } from "@/lib/identity";

const dancingFont = Dancing_Script({ subsets: ["latin"], weight: ["400", "600", "700"] });

const NAME_REGEX = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/;

// Paso obligatorio para cualquier cuenta (también las de Google): nombre, apellido, DNI y nacimiento
export default function CompletarPerfilPage() {
  const router = useRouter();

  const [account, setAccount] = useState(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dni, setDni] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.replace("/");
        return;
      }

      // Si ya los tiene (o llegaron desde el registro por mail), seguimos de largo
      const personal = await ensureUserIdentity(session.user);
      if (personal.complete) {
        router.replace("/sala-espera");
        return;
      }

      const md = session.user.user_metadata || {};
      const fullName = (md.full_name || md.name || "").trim();
      const [guessFirst, ...guessRest] = fullName.split(/\s+/);
      setAccount({ email: session.user.email });
      setFirstName(md.first_name || md.given_name || guessFirst || "");
      setLastName(md.last_name || md.family_name || guessRest.join(" ") || "");
      setDni(md.dni ? String(md.dni).replace(/\D/g, "") : "");
      setBirthDate(md.birth_date || "");

      if (personal.reason === "dni" || new URLSearchParams(window.location.search).get("motivo") === "dni") {
        setErrors({ dni: "Ese DNI ya está registrado en otra cuenta." });
      }
      setReady(true);
    })();
  }, [router]);

  const clearError = (field) => setErrors((prev) => ({ ...prev, [field]: null }));

  // DD/MM/AAAA mientras se escribe
  const handleDateChange = (e) => {
    let value = e.target.value.replace(/\D/g, "").slice(0, 8);
    if (value.length > 4) value = `${value.slice(0, 2)}/${value.slice(2, 4)}/${value.slice(4)}`;
    else if (value.length > 2) value = `${value.slice(0, 2)}/${value.slice(2)}`;
    setBirthDate(value);
    clearError("birthDate");
  };

  const validate = () => {
    const e = {};
    if (!firstName.trim() || !NAME_REGEX.test(firstName.trim())) e.firstName = "Solo letras.";
    if (!lastName.trim() || !NAME_REGEX.test(lastName.trim())) e.lastName = "Solo letras.";
    if (!/^\d{7,8}$/.test(dni)) e.dni = "DNI de 7 u 8 números, sin puntos.";

    if (birthDate.length !== 10) {
      e.birthDate = "Formato DD/MM/AAAA.";
    } else {
      const [d, m, y] = birthDate.split("/").map((n) => parseInt(n, 10));
      const selected = new Date(y, m - 1, d);
      const today = new Date();
      if (selected.getFullYear() !== y || selected.getMonth() !== m - 1 || selected.getDate() !== d) {
        e.birthDate = "Fecha inválida.";
      } else if (selected >= today) {
        e.birthDate = "No puede ser futura.";
      } else {
        let age = today.getFullYear() - y;
        if (today.getMonth() < m - 1 || (today.getMonth() === m - 1 && today.getDate() < d)) age--;
        if (age < 13) e.birthDate = "Tenés que ser mayor de 13 años.";
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (saving || !validate()) return;
    setSaving(true);

    const [d, m, y] = birthDate.split("/");
    const { error } = await supabase.from("user_identity").insert({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      dni,
      birth_date: `${y}-${m}-${d}`,
    });

    if (error) {
      console.error("Error guardando los datos:", error.message);
      setErrors(
        error.code === "23505"
          ? { dni: "Ese DNI ya está registrado en otra cuenta." }
          : { general: "No se pudieron guardar tus datos. Probá de nuevo." }
      );
      setSaving(false);
      return;
    }

    // El DNI y la fecha viven solo en la tabla segura: los sacamos de los metadatos de la cuenta
    await supabase.auth.updateUser({ data: { dni: null, birth_date: null } });
    clearIdentityCache();
    router.replace("/sala-espera");
  };

  const handleSignOut = async () => {
    clearIdentityCache();
    await supabase.auth.signOut();
    router.replace("/");
  };

  if (!ready) return null;

  const inputClass = (field) =>
    `w-full bg-[#1A1A1A]/90 border text-white rounded-full py-3.5 pr-4 focus:outline-none transition-colors text-sm ${
      errors[field] ? "border-red-500/50 focus:border-red-500" : "border-zinc-800/80 focus:border-[#F2879D]"
    }`;

  return (
    <div className="min-h-screen bg-[#121212] flex flex-col relative font-sans text-zinc-200">
      <div className="fixed top-0 left-0 w-full h-[30vh] z-0">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#121212]/80 to-[#121212] z-10"></div>
        <img src="/tazas-inicio.png" alt="" className="w-full h-full object-cover object-center opacity-70" />
      </div>

      <div className="relative z-10 flex-1 flex flex-col px-6 pt-12 pb-8 overflow-y-auto custom-scrollbar">
        <div className="flex flex-col items-center mb-2 text-center mt-auto">
          <div className="flex items-center justify-center">
            <h1 className={`text-[44px] text-white leading-none tracking-wide ${dancingFont.className}`}>Completá tu perfil</h1>
            <Heart size={26} strokeWidth={2.5} className="text-[#F2879D] ml-2 mt-2" fill="transparent" />
          </div>
          <p className="text-xs text-zinc-400 mt-3 max-w-xs leading-relaxed">
            Necesitamos estos datos para crear tu espacio. Solo vos podés verlos.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 mt-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <User size={18} className={errors.firstName ? "text-red-400" : "text-zinc-500"} />
              </div>
              <input
                type="text"
                placeholder="Nombre"
                value={firstName}
                onChange={(e) => { setFirstName(e.target.value); clearError("firstName"); }}
                className={`${inputClass("firstName")} pl-11`}
              />
              {errors.firstName && <p className="text-[10px] text-red-400 absolute -bottom-4 left-4">{errors.firstName}</p>}
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder="Apellido"
                value={lastName}
                onChange={(e) => { setLastName(e.target.value); clearError("lastName"); }}
                className={`${inputClass("lastName")} pl-4`}
              />
              {errors.lastName && <p className="text-[10px] text-red-400 absolute -bottom-4 left-4">{errors.lastName}</p>}
            </div>
          </div>

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <CreditCard size={18} className={errors.dni ? "text-red-400" : "text-zinc-500"} />
            </div>
            <input
              type="text"
              inputMode="numeric"
              placeholder="DNI (sin puntos)"
              value={dni}
              maxLength={8}
              onChange={(e) => { setDni(e.target.value.replace(/\D/g, "")); clearError("dni"); }}
              className={`${inputClass("dni")} pl-11`}
            />
            {errors.dni && <p className="text-[10px] text-red-400 absolute -bottom-4 left-4">{errors.dni}</p>}
          </div>

          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <Calendar size={18} className={errors.birthDate ? "text-red-400" : "text-zinc-500"} />
            </div>
            <input
              type="tel"
              placeholder="Nacimiento (DD/MM/AAAA)"
              value={birthDate}
              onChange={handleDateChange}
              className={`${inputClass("birthDate")} pl-11`}
            />
            {errors.birthDate && <p className="text-[10px] text-red-400 absolute -bottom-4 left-4">{errors.birthDate}</p>}
          </div>

          {errors.general && <p className="text-xs text-red-400 text-center">{errors.general}</p>}

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-gradient-to-r from-[#F497A9] to-[#F2879D] text-black font-semibold rounded-full py-3.5 mt-2 flex items-center justify-center gap-2 active:scale-[0.98] transition-all shadow-[0_4px_15px_rgba(242,135,157,0.2)] text-sm disabled:opacity-70"
          >
            {saving ? "Guardando..." : "Continuar"} <ArrowRight size={18} />
          </button>
        </form>

        <div className="text-center mt-auto pt-8">
          {account && <p className="text-[11px] text-zinc-500">Sesión iniciada como {account.email}</p>}
          <button onClick={handleSignOut} className="text-xs text-[#F2879D] underline underline-offset-2 mt-1">
            Usar otra cuenta
          </button>
        </div>
      </div>
    </div>
  );
}
