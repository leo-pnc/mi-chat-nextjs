'use client';

import { useEffect, useState, useCallback } from 'react';
import { Sparkles, Gift, Flame, BookHeart, Lock } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

const COOKIE_POOL = {
  clasica: [
    "El amor es paciente, es bondadoso; no guarda rencor. — 1 Corintios 13:4",
    "Donde hay amor, no falta nada; y en los días grises, somos el refugio del otro.",
    "Más valen dos que uno, porque si uno cae, el otro lo levanta. — Eclesiastés 4:9-10",
    "No importa qué tan difícil sea el día, mientras terminemos la noche hablando juntos.",
    "Sobre todo, vístanse de amor, que es el lazo perfecto. — Colosenses 3:14",
    "A veces no hace falta resolver el problema hoy, solo abrazarse y descansar."
  ],
  desafio: [
    "Mandale ahora mismo una foto de lo que estás haciendo.",
    "Decile una cosa puntual que te gustó o agradecés de esta semana.",
    "Mandale un audio de 10 segundos diciéndole qué es lo primero que querés hacer cuando se vean.",
    "Escribile un recuerdo lindo que se te venga a la mente ahora.",
    "Proponé un plan distinto para el próximo finde (aunque sea en casa)."
  ],
  vale: [
    "Vale por un masaje de 10 minutos sin excusas.",
    "Vale por elegir la película o serie de hoy.",
    "Vale por un mimo extra y un abrazo de 20 segundos apenas nos veamos.",
    "Vale por dejar que el otro elija el próximo gusto o postre."
  ]
};

const CATEGORY_STYLES = {
  clasica: {
    label: 'Clásica • Reflexión',
    Icon: BookHeart,
    card: 'bg-gradient-to-br from-[#2B2620] to-[#1D1A16] border-[#E8D5B7]/40',
    badge: 'bg-[#E8D5B7]/15 text-[#F3E5CE] border-[#E8D5B7]/30',
    accent: 'text-[#F3E5CE]',
    glow: 'shadow-[0_0_25px_rgba(232,213,183,0.12)]'
  },
  desafio: {
    label: 'Desafío de hoy',
    Icon: Flame,
    card: 'bg-gradient-to-br from-[#33210F] to-[#1F150B] border-[#F59E0B]/50',
    badge: 'bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/35',
    accent: 'text-[#FCD34D]',
    glow: 'shadow-[0_0_25px_rgba(245,158,11,0.18)]'
  },
  vale: {
    label: 'Vale especial • Rara',
    Icon: Gift,
    card: 'bg-gradient-to-br from-[#361626] to-[#200E17] border-[#F2879D]/60',
    badge: 'bg-[#F2879D]/20 text-[#FFB3C1] border-[#F2879D]/40',
    accent: 'text-[#FFB3C1]',
    glow: 'shadow-[0_0_30px_rgba(242,135,157,0.28)]'
  }
};

// Fecha local (YYYY-MM-DD) para que resetee exacto a las 00:00 de Argentina
const getTodayLocal = () => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

// Probabilidad: 55% clásica, 30% desafío, 15% vale (rara)
const pickRandomCookie = () => {
  const r = Math.random();
  let category = 'clasica';
  if (r > 0.85) category = 'vale';
  else if (r > 0.55) category = 'desafio';

  const list = COOKIE_POOL[category];
  const message = list[Math.floor(Math.random() * list.length)];
  return { category, message };
};

export default function FortuneCookieCard({ currentUser, partnerName, partnerDisplayName }) {
  const [myCookie, setMyCookie] = useState(null);
  const [partnerCookie, setPartnerCookie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [taps, setTaps] = useState(0);
  const [shaking, setShaking] = useState(false);
  const [cracking, setCracking] = useState(false);
  const [particles, setParticles] = useState([]);

  const today = getTodayLocal();

  const loadCookies = useCallback(async () => {
    if (!currentUser || !partnerName) return;
    const { data } = await supabase
      .from('daily_cookies')
      .select('*')
      .eq('date', today)
      .in('user_name', [currentUser, partnerName]);

    if (data) {
      setMyCookie(data.find((c) => c.user_name === currentUser) || null);
      setPartnerCookie(data.find((c) => c.user_name === partnerName) || null);
    }
    setLoading(false);
  }, [currentUser, partnerName, today]);

  useEffect(() => {
    if (!currentUser || !partnerName) return;
    loadCookies();

    const channelName = `daily-cookies-changes-${currentUser}-${Date.now()}`;
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'daily_cookies', filter: `date=eq.${today}` },
        (payload) => {
          if (payload.new.user_name === partnerName) setPartnerCookie(payload.new);
          if (payload.new.user_name === currentUser) setMyCookie(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadCookies, currentUser, partnerName, today]);

  const spawnCrumbs = () => {
    const newParticles = Array.from({ length: 16 }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.4;
      const dist = 45 + Math.random() * 65;
      return {
        id: i,
        tx: `${Math.cos(angle) * dist}px`,
        ty: `${Math.sin(angle) * dist - 10}px`,
        size: 4 + Math.random() * 5,
        color: i % 3 === 0 ? '#FCD34D' : i % 3 === 1 ? '#F2879D' : '#E8D5B7'
      };
    });
    setParticles(newParticles);
    setTimeout(() => setParticles([]), 750);
  };

  const handleTapCookie = async () => {
    if (myCookie || cracking) return;

    const nextTaps = taps + 1;
    setTaps(nextTaps);
    setShaking(true);
    setTimeout(() => setShaking(false), 260);

    // Vibración en celular (Android/navegadores compatibles)
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(nextTaps < 3 ? 25 : [45, 30, 60]);
    }

    if (nextTaps >= 3) {
      setCracking(true);
      spawnCrumbs();

      const picked = pickRandomCookie();
      const newRow = {
        user_name: currentUser,
        date: today,
        category: picked.category,
        message: picked.message
      };

      // Guardamos en Supabase
      const { data, error } = await supabase
        .from('daily_cookies')
        .upsert(newRow, { onConflict: 'user_name,date' })
        .select()
        .single();

      setTimeout(() => {
        setMyCookie(error ? newRow : data);
        setCracking(false);
        setTaps(0);
      }, 420);
    }
  };

  if (loading) return null;

  // --- VISTA CERRADA (SIN ABRIR) ---
  if (!myCookie) {
    return (
      <div
        onClick={handleTapCookie}
        className="relative overflow-hidden rounded-[28px] p-5 border border-[#F59E0B]/40 bg-gradient-to-br from-[#2C1E14] via-[#1E1715] to-[#261822] shadow-[0_10px_30px_rgba(245,158,11,0.12)] cursor-pointer select-none active:scale-[0.98] transition-transform"
      >
        {/* Brillo de fondo */}
        <div className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#F59E0B]/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-[#F2879D]/15 blur-2xl" />

        {/* Badge si la pareja ya la abrió */}
        {partnerCookie && (
          <div className="mb-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2879D]/15 border border-[#F2879D]/30 text-[11px] font-medium text-[#FFB3C1]">
            <Sparkles size={12} />
            {partnerDisplayName} ya abrió la suya hoy
          </div>
        )}

        <div className="flex items-center gap-4 relative z-10">
          {/* Galleta + partículas */}
          <div className="relative w-16 h-16 flex items-center justify-center flex-shrink-0">
            <span
              className={`text-5xl drop-shadow-[0_6px_12px_rgba(0,0,0,0.45)] transition-transform ${
                cracking ? 'scale-125 opacity-0 duration-300' : shaking ? 'cookie-shake-strong' : 'cookie-wiggle'
              }`}
              style={{ transform: !cracking ? `scale(${1 + taps * 0.08})` : undefined }}
            >
              🥠
            </span>

            {particles.map((p) => (
              <span
                key={p.id}
                className="cookie-crumb"
                style={{
                  '--tx': p.tx,
                  '--ty': p.ty,
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color
                }}
              />
            ))}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[10px] tracking-[0.18em] uppercase text-[#FCD34D] font-bold">
                Galleta de la suerte
              </span>
              <div className="flex gap-1">
                {[1, 2, 3].map((dot) => (
                  <span
                    key={dot}
                    className={`w-2 h-2 rounded-full transition-colors duration-200 ${
                      taps >= dot ? 'bg-[#FCD34D]' : 'bg-white/15'
                    }`}
                  />
                ))}
              </div>
            </div>

            <p className="text-sm font-medium text-[#FDF2F2] leading-snug">
              {taps === 0 && 'Tocá 3 veces para romper tu galleta de hoy'}
              {taps === 1 && '¡Seguí tocando! Ya casi se rompe...'}
              {taps === 2 && '¡Un toque más! ✨'}
              {taps >= 3 && '¡Crack! Abriendo...'}
            </p>
          </div>
        </div>

        <style jsx>{`
          .cookie-wiggle {
            animation: wiggle 2.6s ease-in-out infinite;
          }
          .cookie-shake-strong {
            animation: shakeStrong 0.25s ease-in-out;
          }
          .cookie-crumb {
            position: absolute;
            border-radius: 9999px;
            pointer-events: none;
            animation: crumbFly 0.7s ease-out forwards;
          }
          @keyframes wiggle {
            0%, 82%, 100% { transform: rotate(0deg); }
            86% { transform: rotate(-6deg); }
            90% { transform: rotate(6deg); }
            94% { transform: rotate(-4deg); }
            98% { transform: rotate(3deg); }
          }
          @keyframes shakeStrong {
            0%, 100% { transform: translateX(0) rotate(0deg); }
            25% { transform: translateX(-5px) rotate(-10deg); }
            75% { transform: translateX(5px) rotate(10deg); }
          }
          @keyframes crumbFly {
            0% { transform: translate(0, 0) scale(1); opacity: 1; }
            100% { transform: translate(var(--tx), var(--ty)) scale(0.2); opacity: 0; }
          }
        `}</style>
      </div>
    );
  }

  // --- VISTA ABIERTA ---
  const myStyle = CATEGORY_STYLES[myCookie.category] || CATEGORY_STYLES.clasica;
  const MyIcon = myStyle.Icon;

  const partnerStyle = partnerCookie
    ? CATEGORY_STYLES[partnerCookie.category] || CATEGORY_STYLES.clasica
    : null;

  return (
    <div className={`rounded-[28px] p-5 border transition-all duration-500 ${myStyle.card} ${myStyle.glow}`}>
      {/* Mi galleta */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold tracking-wider uppercase ${myStyle.badge}`}>
          <MyIcon size={12} />
          {myStyle.label}
        </span>
        <span className="text-lg">🥠✨</span>
      </div>

      <p className="text-[15px] text-[#FDF2F2] font-serif italic leading-relaxed mb-4">
        "{myCookie.message}"
      </p>

      {/* Galleta de la pareja */}
      <div className="pt-3 border-t border-white/10">
        {partnerCookie ? (
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] tracking-widest uppercase text-zinc-400 font-semibold">
                La de {partnerDisplayName}
              </span>
              <span className={`text-[10px] font-semibold ${partnerStyle.accent}`}>
                {partnerStyle.label}
              </span>
            </div>
            <p className="text-xs text-zinc-300 italic leading-snug">
              "{partnerCookie.message}"
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <Lock size={12} className="text-zinc-500" />
            <span>Esperando a que {partnerDisplayName} abra la suya hoy...</span>
          </div>
        )}
      </div>
    </div>
  );
}