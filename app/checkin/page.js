'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft, CalendarCheck, CircleCheck, Calendar, TrendingUp,
  Flame, HeartHandshake, HeartCrack, Heart,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { getIdentityOrRedirect } from '@/lib/identity';
import { getPartnerName, CHECKIN_MOODS, getWeekStart, formatWeekLabel, getCheckinMood } from '@/lib/config';
import { Dancing_Script } from 'next/font/google';

const dancingFont = Dancing_Script({
  subsets: ['latin'],
  weight: ['400', '500'],
});

const WALLPAPER_ICONS = [Calendar, TrendingUp];
const WALLPAPER_POSITIONS = [
  { top: '4%', left: '8%', rotate: -12, size: 30 },
  { top: '9%', left: '78%', rotate: 18, size: 26 },
  { top: '20%', left: '35%', rotate: -6, size: 22 },
  { top: '28%', left: '92%', rotate: 10, size: 30 },
  { top: '36%', left: '4%', rotate: 22, size: 24 },
  { top: '15%', left: '55%', rotate: 24, size: 20 },
  { top: '48%', left: '58%', rotate: -18, size: 28 },
  { top: '58%', left: '18%', rotate: 8, size: 22 },
  { top: '68%', left: '85%', rotate: -10, size: 26 },
  { top: '78%', left: '45%', rotate: 16, size: 24 },
  { top: '88%', left: '10%', rotate: -20, size: 30 },
  { top: '95%', left: '70%', rotate: 12, size: 22 },
];

function prevWeek(weekStartStr) {
  const d = new Date(`${weekStartStr}T00:00:00`);
  d.setDate(d.getDate() - 7);
  return d.toISOString().slice(0, 10);
}

function computeStreak(weekMap, currentUser, partnerName) {
  const thisWeek = getWeekStart();
  const thisWeekEntries = weekMap[thisWeek];
  const currentComplete = !!(thisWeekEntries && thisWeekEntries[currentUser] && thisWeekEntries[partnerName]);

  let cursor = currentComplete ? thisWeek : prevWeek(thisWeek);
  let streak = 0;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const entries = weekMap[cursor];
    if (entries && entries[currentUser] && entries[partnerName]) {
      streak += 1;
      cursor = prevWeek(cursor);
    } else {
      break;
    }
  }

  return { streak, currentComplete };
}

function getSyncMessage(diff) {
  if (diff === 0) return { title: 'Totalmente sincronizados', detail: 'Sienten exactamente lo mismo esta semana.', Icon: HeartHandshake, accent: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' };
  if (diff === 1) return { title: 'Bastante alineados', detail: 'Están cerca, con algún matiz distinto.', Icon: Heart, accent: 'border-[#F2879D]/40 bg-[#F2879D]/10 text-[#FFB3C1]' };
  if (diff === 2) return { title: 'Un poco desalineados', detail: 'Puede valer la pena charlar cómo se sintió cada uno.', Icon: HeartCrack, accent: 'border-amber-500/40 bg-amber-500/10 text-amber-300' };
  return { title: 'Bastante desalineados', detail: 'Vivieron la semana muy distinto — dedicarle un rato a hablarlo puede ayudar.', Icon: HeartCrack, accent: 'border-rose-500/40 bg-rose-500/10 text-rose-300' };
}

function buildSegments(points) {
  const segments = [];
  let current = [];
  points.forEach((p) => {
    if (p === null) {
      if (current.length > 1) segments.push(current);
      current = [];
    } else {
      current.push(p);
    }
  });
  if (current.length > 1) segments.push(current);
  return segments;
}

const CHART_WIDTH = 280;
const CHART_HEIGHT = 90;
const CHART_PAD_Y = 12;

function scoreToY(score) {
  return CHART_HEIGHT - CHART_PAD_Y - ((score - 1) / 4) * (CHART_HEIGHT - CHART_PAD_Y * 2);
}

export default function CheckinPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);
  const [checkins, setCheckins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMood, setSelectedMood] = useState(null);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  const weekStart = getWeekStart();
  const partnerName = currentUser ? getPartnerName(currentUser) : null;

  const dayIndex = (new Date().getDay() + 6) % 7;
  const isWednesday = dayIndex === 2;

  const loadCheckins = useCallback(async () => {
    const { data, error } = await supabase
      .from('weekly_checkins')
      .select('*')
      .order('week_start', { ascending: false });
    if (error) {
      console.error('Error cargando chequeos semanales:', error);
      return;
    }
    setCheckins(data || []);
  }, []);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/');
        return;
      }
      const identity = await getIdentityOrRedirect(router);
      if (!identity) return;
      setCurrentUser(identity.name);
      await loadCheckins();
      setLoading(false);
    })();
  }, [router, loadCheckins]);

  useEffect(() => {
    const channel = supabase
      .channel('weekly-checkins-page')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'weekly_checkins' }, () => {
        loadCheckins();
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [loadCheckins]);

  const myCheckinThisWeek = checkins.find((c) => c.user_name === currentUser && c.week_start === weekStart);
  const partnerCheckinThisWeek = partnerName
    ? checkins.find((c) => c.user_name === partnerName && c.week_start === weekStart)
    : null;

  const canAnswer = isWednesday || (dayIndex > 2 && !myCheckinThisWeek);

  useEffect(() => {
    if (myCheckinThisWeek) {
      setSelectedMood(myCheckinThisWeek.mood);
      setComment(myCheckinThisWeek.comment || '');
    }
  }, [myCheckinThisWeek?.mood, myCheckinThisWeek?.comment]);

  async function submitCheckin() {
    if (!selectedMood || !currentUser) return;
    setSaving(true);
    const { error } = await supabase.from('weekly_checkins').upsert({
      user_name: currentUser,
      week_start: weekStart,
      mood: selectedMood,
      comment: comment.trim() || null,
    });
    setSaving(false);
    if (error) {
      console.error('Error guardando chequeo semanal:', error);
      return;
    }
    await loadCheckins();
  }

  const weekMap = useMemo(() => {
    const map = {};
    checkins.forEach((c) => {
      if (!map[c.week_start]) map[c.week_start] = {};
      map[c.week_start][c.user_name] = c;
    });
    return map;
  }, [checkins]);

  const orderedWeeks = useMemo(
    () => Object.keys(weekMap).sort((a, b) => (a < b ? 1 : -1)),
    [weekMap]
  );

  const { streak, currentComplete } = useMemo(
    () => (currentUser && partnerName ? computeStreak(weekMap, currentUser, partnerName) : { streak: 0, currentComplete: false }),
    [weekMap, currentUser, partnerName]
  );

  const myMoodDef = getCheckinMood(myCheckinThisWeek?.mood);
  const partnerMoodDef = getCheckinMood(partnerCheckinThisWeek?.mood);
  const bothAnsweredThisWeek = !!myMoodDef && !!partnerMoodDef;
  const scoreDiff = bothAnsweredThisWeek ? Math.abs(myMoodDef.score - partnerMoodDef.score) : null;
  const syncInfo = scoreDiff !== null ? getSyncMessage(scoreDiff) : null;

  const chartWeeks = useMemo(() => orderedWeeks.slice(0, 8).slice().reverse(), [orderedWeeks]);

  const chart = useMemo(() => {
    if (!currentUser || !partnerName || chartWeeks.length < 2) return null;

    const n = chartWeeks.length;
    const xs = chartWeeks.map((_, i) => (n === 1 ? CHART_WIDTH / 2 : (i / (n - 1)) * CHART_WIDTH));

    const myPoints = chartWeeks.map((week, i) => {
      const entry = weekMap[week]?.[currentUser];
      const def = entry ? getCheckinMood(entry.mood) : null;
      return def ? [xs[i], scoreToY(def.score)] : null;
    });
    const partnerPoints = chartWeeks.map((week, i) => {
      const entry = weekMap[week]?.[partnerName];
      const def = entry ? getCheckinMood(entry.mood) : null;
      return def ? [xs[i], scoreToY(def.score)] : null;
    });

    return {
      xs,
      mySegments: buildSegments(myPoints),
      partnerSegments: buildSegments(partnerPoints),
      myDots: myPoints.filter(Boolean),
      partnerDots: partnerPoints.filter(Boolean),
    };
  }, [chartWeeks, weekMap, currentUser, partnerName]);

  if (loading || !currentUser) return null;

  const activeMoodDef = getCheckinMood(selectedMood);
  const activeMoodColor = activeMoodDef?.color || '#F2879D';

  return (
    <div className="h-[100dvh] overflow-y-auto bg-[#121212] text-white font-sans relative overflow-x-hidden pb-12">
      {/* Fondo sutil */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden opacity-[0.04]" aria-hidden="true">
        {WALLPAPER_POSITIONS.map((p, i) => {
          const WIcon = WALLPAPER_ICONS[i % WALLPAPER_ICONS.length];
          return (
            <WIcon
              key={i}
              size={p.size}
              strokeWidth={1.75}
              className="absolute text-[#95D2B3]"
              style={{ top: p.top, left: p.left, transform: `rotate(${p.rotate}deg)` }}
            />
          );
        })}
      </div>

      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-6 pt-6 pb-4 bg-[#121212]/90 backdrop-blur-md border-b border-zinc-800/70">
        <button
          onClick={() => router.push('/menu')}
          title="Volver"
          aria-label="Volver"
          className="w-10 h-10 rounded-full bg-[#1C1C1E] border border-zinc-800 flex items-center justify-center text-zinc-300 active:scale-90 transition-transform"
        >
          <ArrowLeft size={19} />
        </button>

        <div className="flex items-center gap-2">
          <h1 className={`text-3xl text-[#FDF2F2] font-normal leading-none ${dancingFont.className}`}>
            Chequeo semanal
          </h1>
          <CalendarCheck size={18} className="text-[#95D2B3] mt-1" />
        </div>

        <div className="w-10" />
      </header>

      {/* Contenido */}
      <main className="relative z-10 px-6 pt-5 space-y-5">
        {streak > 0 && (
          <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <Flame size={20} className="text-amber-400 flex-shrink-0" fill="currentColor" fillOpacity={0.3} />
            <span className="leading-snug">
              <strong>{streak}</strong> semana{streak === 1 ? '' : 's'} seguida{streak === 1 ? '' : 's'} respondiendo los dos
              {!currentComplete && ' — respondé esta semana para seguir la racha'}
            </span>
          </div>
        )}

        {/* Tarjeta principal */}
        <div className="rounded-3xl border border-zinc-800 bg-[#1C1C1E] p-5">
          <h3 className="text-base font-medium text-[#FDF2F2] text-center">
            ¿Cómo estamos como pareja esta semana?
          </h3>
          <p className="text-[11px] uppercase tracking-widest text-zinc-500 text-center mt-1 mb-5">
            Semana del {formatWeekLabel(weekStart)}
          </p>

          {canAnswer ? (
            <>
              <div className="flex flex-col items-center mb-5">
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-2 border transition-colors duration-300"
                  style={{
                    backgroundColor: `${activeMoodColor}18`,
                    borderColor: `${activeMoodColor}50`,
                    color: activeMoodColor,
                  }}
                >
                  {activeMoodDef ? <activeMoodDef.Icon size={28} strokeWidth={2.2} /> : <Calendar size={26} strokeWidth={2.2} />}
                </div>
                <span className="text-sm font-medium transition-colors duration-300" style={{ color: activeMoodColor }}>
                  {activeMoodDef?.text || 'Elegí cómo vienen'}
                </span>
              </div>

              <div className="flex justify-center gap-2.5 mb-5">
                {CHECKIN_MOODS.map((m) => {
                  const isSelected = selectedMood === m.key;
                  return (
                    <button
                      key={m.key}
                      onClick={() => setSelectedMood(m.key)}
                      title={m.text}
                      className="w-11 h-11 rounded-full flex items-center justify-center border transition-all active:scale-90"
                      style={{
                        backgroundColor: isSelected ? `${m.color}25` : '#27272A',
                        borderColor: isSelected ? m.color : 'rgba(255,255,255,0.08)',
                        color: isSelected ? m.color : '#A1A1AA',
                        transform: isSelected ? 'scale(1.1)' : 'scale(1)',
                      }}
                    >
                      <m.Icon size={19} strokeWidth={2.4} />
                    </button>
                  );
                })}
              </div>

              <textarea
                className="w-full rounded-2xl bg-[#121212] border border-zinc-800 px-4 py-3 text-sm text-[#FDF2F2] placeholder:text-zinc-500 focus:outline-none focus:border-[#F2879D]/60 resize-none mb-4"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Comentario opcional... (¿qué estuvo bien? ¿qué mejorarías?)"
                rows={3}
              />

              <button
                className="w-full py-3 rounded-full bg-[#F2879D] text-[#121212] font-semibold text-sm active:scale-[0.98] transition-transform disabled:opacity-40"
                onClick={submitCheckin}
                disabled={!selectedMood || saving}
              >
                {myCheckinThisWeek ? 'Actualizar respuesta' : 'Enviar respuesta'}
              </button>

              <p className="text-xs text-zinc-400 text-center mt-3">
                {partnerCheckinThisWeek ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-400">
                    {partnerName} ya respondió esta semana <CircleCheck size={14} />
                  </span>
                ) : (
                  `${partnerName} todavía no respondió esta semana`
                )}
              </p>
            </>
          ) : (
            <div className="flex flex-col items-center text-center">
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mb-2 border"
                style={{
                  backgroundColor: `${myMoodDef?.color || '#95D2B3'}18`,
                  borderColor: `${myMoodDef?.color || '#95D2B3'}50`,
                  color: myMoodDef?.color || '#95D2B3',
                }}
              >
                {myMoodDef ? <myMoodDef.Icon size={28} strokeWidth={2.2} /> : <Calendar size={26} strokeWidth={2.2} />}
              </div>
              <span className="text-sm font-medium mb-3" style={{ color: myMoodDef?.color || '#FDF2F2' }}>
                {myMoodDef ? myMoodDef.text : 'Todavía sin responder'}
              </span>

              {myCheckinThisWeek?.comment && (
                <p className="text-sm italic text-zinc-300 bg-[#121212] border border-zinc-800 rounded-2xl px-4 py-2.5 mb-4">
                  “{myCheckinThisWeek.comment}”
                </p>
              )}

              <p className="text-xs text-zinc-400 leading-relaxed inline-flex items-center justify-center gap-1.5 flex-wrap">
                <Calendar size={13} className="text-zinc-500" />
                {myCheckinThisWeek
                  ? 'Ya respondiste esta semana — el próximo chequeo se habilita el miércoles.'
                  : 'Este chequeo se responde los miércoles. Volvé ese día para contarnos cómo vienen.'}
              </p>

              <p className="text-xs text-zinc-400 mt-3">
                {partnerCheckinThisWeek ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-400">
                    {partnerName} ya respondió esta semana <CircleCheck size={14} />
                  </span>
                ) : (
                  `${partnerName} todavía no respondió esta semana`
                )}
              </p>
            </div>
          )}
        </div>

        {/* Sincronía */}
        {syncInfo && (
          <div className={`rounded-3xl border p-4 flex items-center gap-3.5 ${syncInfo.accent}`}>
            <syncInfo.Icon size={24} className="flex-shrink-0" />
            <div>
              <div className="text-sm font-semibold text-[#FDF2F2]">{syncInfo.title}</div>
              <div className="text-xs opacity-90 mt-0.5">{syncInfo.detail}</div>
            </div>
          </div>
        )}

        {/* Tendencia */}
        <section className="rounded-3xl border border-zinc-800 bg-[#1C1C1E] p-5 space-y-4">
          <h3 className="text-[11px] uppercase tracking-widest text-zinc-400 font-semibold">
            Tendencia
          </h3>

          {orderedWeeks.length === 0 && (
            <p className="text-xs text-zinc-500 text-center py-4">
              Todavía no hay chequeos. ¡Esta puede ser la primera semana!
            </p>
          )}

          {chart && (
            <div>
              <svg
                className="w-full h-24 overflow-visible"
                viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
                preserveAspectRatio="none"
              >
                {[1, 2, 3, 4, 5].map((s) => (
                  <line
                    key={s}
                    x1={0}
                    x2={CHART_WIDTH}
                    y1={scoreToY(s)}
                    y2={scoreToY(s)}
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth={1}
                  />
                ))}

                {chart.partnerSegments.map((seg, i) => (
                  <polyline
                    key={`p-${i}`}
                    points={seg.map(([x, y]) => `${x},${y}`).join(' ')}
                    fill="none"
                    stroke="#95D2B3"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
                {chart.partnerDots.map(([x, y], i) => (
                  <circle key={`pd-${i}`} cx={x} cy={y} r={3} fill="#95D2B3" />
                ))}

                {chart.mySegments.map((seg, i) => (
                  <polyline
                    key={`m-${i}`}
                    points={seg.map(([x, y]) => `${x},${y}`).join(' ')}
                    fill="none"
                    stroke="#F2879D"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
                {chart.myDots.map(([x, y], i) => (
                  <circle key={`md-${i}`} cx={x} cy={y} r={3} fill="#F2879D" />
                ))}
              </svg>

              <div className="flex items-center justify-center gap-5 mt-3 text-[11px] text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F2879D]" /> Vos
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#95D2B3]" /> {partnerName}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2.5 pt-2">
            {orderedWeeks.map((week) => {
              const entries = weekMap[week];
              return (
                <div key={week} className="rounded-2xl bg-[#121212] border border-zinc-800/80 p-3.5">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold mb-2">
                    {formatWeekLabel(week)}
                  </div>
                  <div className="space-y-1.5">
                    {[currentUser, partnerName].map((name) => {
                      const entry = entries[name];
                      const m = entry ? getCheckinMood(entry.mood) : null;
                      return (
                        <div key={name} className="flex items-start gap-2.5 text-xs">
                          <span className="text-zinc-400 w-14 flex-shrink-0 font-medium">
                            {name === currentUser ? 'Vos' : name}
                          </span>
                          <span className="flex-shrink-0 mt-0.5 text-zinc-500">
                            {m ? <m.Icon size={15} style={{ color: m.color }} /> : entry ? entry.mood : '—'}
                          </span>
                          {entry?.comment && (
                            <span className="text-zinc-300 leading-snug">{entry.comment}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}