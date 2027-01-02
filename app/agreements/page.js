'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Star, Handshake } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { getIdentityOrRedirect } from '@/lib/identity';
import { TOPIC_CHATS, CHAT_TITLES, CHAT_ICONS } from '@/lib/config';
import { Dancing_Script } from 'next/font/google';

const dancingFont = Dancing_Script({
  subsets: ['latin'],
  weight: ['400', '500'],
});

const WALLPAPER_ICONS = [Star, Handshake];
const WALLPAPER_POSITIONS = [
  { top: '4%', left: '8%', rotate: -12, size: 28 },
  { top: '9%', left: '78%', rotate: 18, size: 24 },
  { top: '20%', left: '35%', rotate: -6, size: 20 },
  { top: '28%', left: '92%', rotate: 10, size: 28 },
  { top: '36%', left: '4%', rotate: 22, size: 22 },
  { top: '15%', left: '55%', rotate: 24, size: 18 },
  { top: '48%', left: '58%', rotate: -18, size: 26 },
  { top: '58%', left: '18%', rotate: 8, size: 20 },
  { top: '68%', left: '85%', rotate: -10, size: 24 },
  { top: '78%', left: '45%', rotate: 16, size: 22 },
  { top: '88%', left: '10%', rotate: -20, size: 28 },
  { top: '95%', left: '70%', rotate: 12, size: 20 },
];

export default function AgreementsPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState(null);
  const [agreements, setAgreements] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAgreements = useCallback(async () => {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .in('chat_id', TOPIC_CHATS)
      .eq('important', true)
      .eq('deleted', false)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error cargando acuerdos:', error);
      return;
    }
    setAgreements(data || []);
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
      await loadAgreements();
      setLoading(false);
    })();
  }, [router, loadAgreements]);

  useEffect(() => {
    const channel = supabase
      .channel('agreements-page')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, () => {
        loadAgreements();
      })
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [loadAgreements]);

  async function unmark(id) {
    setAgreements((prev) => prev.filter((m) => m.id !== id));
    const { error } = await supabase.from('messages').update({ important: false }).eq('id', id);
    if (error) {
      console.error('Error quitando marca de importante:', error);
      loadAgreements();
    }
  }

  if (loading || !currentUser) return null;

  return (
    <div className="min-h-screen bg-[#121212] text-white font-sans relative overflow-x-hidden pb-10">
      {/* Fondo sutil con íconos */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden opacity-[0.04]" aria-hidden="true">
        {WALLPAPER_POSITIONS.map((p, i) => {
          const WIcon = WALLPAPER_ICONS[i % WALLPAPER_ICONS.length];
          return (
            <WIcon
              key={i}
              size={p.size}
              strokeWidth={1.75}
              className="absolute text-[#F2879D]"
              style={{ top: p.top, left: p.left, transform: `rotate(${p.rotate}deg)` }}
            />
          );
        })}
      </div>

      {/* Header */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-6 pt-6 pb-4 bg-[#121212]/90 backdrop-blur-md border-b border-zinc-800/70">
        <button
          onClick={() => router.back()}
          title="Volver"
          aria-label="Volver"
          className="w-10 h-10 rounded-full bg-[#1C1C1E] border border-zinc-800 flex items-center justify-center text-zinc-300 active:scale-90 transition-transform"
        >
          <ArrowLeft size={19} />
        </button>

        <div className="flex items-center gap-2">
          <h1 className={`text-3xl text-[#FDF2F2] font-normal leading-none ${dancingFont.className}`}>
            Acuerdos
          </h1>
          <Star size={18} className="text-[#FCD34D] mt-1" fill="currentColor" fillOpacity={0.25} />
        </div>

        <div className="w-10" />
      </header>

      {/* Contenido */}
      <main className="relative z-10 px-6 pt-5 space-y-4">
        {agreements.length === 0 ? (
          <div className="rounded-3xl border border-zinc-800 bg-[#1C1C1E] p-7 text-center mt-8">
            <div className="w-12 h-12 rounded-2xl bg-[#967454]/20 border border-[#967454]/40 text-[#FCD34D] flex items-center justify-center mx-auto mb-3">
              <Star size={22} />
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Todavía no marcaron ningún mensaje como importante.
            </p>
            <p className="text-xs text-zinc-500 mt-2 inline-flex items-center justify-center gap-1 flex-wrap">
              Tocá la estrella <Star size={12} className="text-[#FCD34D]" /> en un mensaje de cualquier chat para guardarlo acá como un acuerdo.
            </p>
          </div>
        ) : (
          agreements.map((msg) => {
            const TopicIcon = CHAT_ICONS[msg.chat_id];
            return (
              <div
                key={msg.id}
                className="rounded-3xl border border-zinc-800 bg-[#1C1C1E] p-5 shadow-sm transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#967454]/20 border border-[#967454]/40 text-[11px] font-medium text-[#F3E5CE]">
                    {TopicIcon && <TopicIcon size={13} />}
                    {CHAT_TITLES[msg.chat_id] || msg.chat_id}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    {new Date(msg.created_at).toLocaleDateString('es-AR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <p className="text-[15px] text-[#FDF2F2] leading-relaxed mb-4">
                  {msg.text}
                </p>

                <div className="flex items-center justify-between pt-3 border-t border-zinc-800/80">
                  <span className="text-xs text-zinc-400 italic">— {msg.sender}</span>
                  <button
                    onClick={() => unmark(msg.id)}
                    title="Quitar de acuerdos"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-800/70 hover:bg-zinc-800 text-[11px] font-medium text-zinc-300 hover:text-[#F2879D] active:scale-95 transition-all"
                  >
                    Quitar <Star size={12} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </main>
    </div>
  );
}