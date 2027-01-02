"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Heart, Search, ChevronRight, Check, CheckCheck, Star, X } from "lucide-react";
import { Dancing_Script } from "next/font/google";
import { supabase } from "@/lib/supabaseClient";
import { MOODS, getPartnerName, TOPIC_CHATS, CHAT_TITLES, CHAT_ICONS, CHAT_COLORS, formatPreviewText } from "@/lib/config";
import { formatPreviewTime } from "@/lib/dateFormat";
import { useProfiles } from "@/lib/profiles";
import { getIdentityOrRedirect } from "@/lib/identity";
import { getCache, setCache } from "@/lib/cache";

const dancingFont = Dancing_Script({ subsets: ["latin"], weight: ["400", "600"] });

function highlight(text, q) {
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = text.split(new RegExp(`(${escaped})`, "gi"));
  return parts.map((p, i) =>
    p.toLowerCase() === q.toLowerCase()
      ? <mark key={i} className="bg-[#F2879D]/25 text-[#F2879D] rounded px-0.5">{p}</mark>
      : <span key={i}>{p}</span>
  );
}

export default function ChatsPage() {
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState(() => getCache("currentUser", null));
  const [partnerMood, setPartnerMood] = useState(() => getCache("partnerMood", "?"));
  const [partnerOnline, setPartnerOnline] = useState(() => getCache("partnerOnline", false));
  const [chatsSummary, setChatsSummary] = useState(() => getCache("chatsSummary", {}));
  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const partnerName = currentUser ? getPartnerName(currentUser) : null;
  const { nameOf, avatarOf } = useProfiles(currentUser);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/");
        return;
      }
      const identity = await getIdentityOrRedirect(router);
      if (!identity) return;
      setCurrentUser(identity.name);
      setCache("currentUser", identity.name);
    })();
  }, [router]);

  const loadChatsSummary = useCallback(async () => {
    if (!partnerName) return;
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .in("chat_id", TOPIC_CHATS)
      .order("created_at", { ascending: true });
    if (error) return;

    const summary = {};
    TOPIC_CHATS.forEach((key) => { summary[key] = { lastMessage: null, unreadCount: 0 }; });
    (data || []).forEach((msg) => {
      const s = summary[msg.chat_id];
      if (!s) return;
      s.lastMessage = msg;
      if (msg.sender === partnerName && !msg.read) s.unreadCount += 1;
    });

    setChatsSummary((prev) => {
      const changed = TOPIC_CHATS.some((key) => {
        const a = prev[key];
        const b = summary[key];
        if (!a || !b) return true;
        return (
          a.lastMessage?.id !== b.lastMessage?.id ||
          a.lastMessage?.text !== b.lastMessage?.text ||
          a.lastMessage?.read !== b.lastMessage?.read ||
          a.lastMessage?.delivered !== b.lastMessage?.delivered ||
          a.lastMessage?.deleted !== b.lastMessage?.deleted ||
          a.unreadCount !== b.unreadCount
        );
      });
      if (!changed) return prev;
      setCache("chatsSummary", summary);
      return summary;
    });
  }, [partnerName]);

  useEffect(() => {
    if (!currentUser || !partnerName) return;

    loadChatsSummary();

    (async () => {
      const { data } = await supabase.from("user_status").select("*").eq("user_name", partnerName).maybeSingle();
      if (data) {
        setPartnerMood(data.mood);
        setCache("partnerMood", data.mood);
      }
    })();

    const messagesChannelName = `chats-list-messages-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const messagesChannel = supabase
      .channel(messagesChannelName)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, (payload) => {
        const chatId = payload.new?.chat_id || payload.old?.chat_id;
        if (!TOPIC_CHATS.includes(chatId)) return;
        loadChatsSummary();
      })
      .subscribe();

    const existingPresence = supabase
      .getChannels()
      .find((c) => c.topic === "realtime:presence-room");
    if (existingPresence) {
      supabase.removeChannel(existingPresence);
    }

    const presenceChannel = supabase.channel("presence-room", {
      config: { presence: { key: currentUser } },
    });
    presenceChannel
      .on("presence", { event: "sync" }, () => {
        const isOnline = !!presenceChannel.presenceState()[partnerName];
        setPartnerOnline(isOnline);
        setCache("partnerOnline", isOnline);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await presenceChannel.track({ user: currentUser, online_at: new Date().toISOString() });
        }
      });

    return () => {
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(presenceChannel);
    };
  }, [currentUser, partnerName, loadChatsSummary]);

  useEffect(() => {
    const q = search.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }
    let cancelled = false;
    setSearching(true);
    const t = setTimeout(async () => {
      const safe = q.replace(/[%_,()]/g, " ");
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .in("chat_id", TOPIC_CHATS)
        .ilike("text", `%${safe}%`)
        .order("created_at", { ascending: false })
        .limit(50);
      if (cancelled) return;
      setResults(
        error ? [] : (data || []).filter((m) => !m.deleted && m.type !== "timeout_start" && m.type !== "timeout_end")
      );
      setSearching(false);
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [search]);

  const openChat = (key) => router.push(`/chat?chatKey=${key}`);
  const query = search.trim();
  const isSearching = query.length > 0;

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-[#121212] text-zinc-200 font-sans relative flex flex-col h-screen overflow-hidden">
      <header className="px-6 pt-12 pb-5 bg-gradient-to-b from-[#2A1B1B] to-[#121212] flex-shrink-0 z-20">
        <div className="flex justify-between items-start">
          <div className="flex flex-col">
            <div className="flex items-center">
              <h1 className={`text-[40px] text-white leading-none ${dancingFont.className}`}>Chats</h1>
              <Heart size={24} className="text-[#F2879D] ml-2 mt-1" strokeWidth={2} />
            </div>
            <p className="text-xs text-zinc-400 font-light flex items-center gap-1.5 mt-2">
              Siempre hay un momento para hablar <Heart size={10} className="text-[#F2879D]" />
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/agreements")}
              aria-label="Mensajes destacados"
              title="Mensajes destacados"
              className="w-11 h-11 rounded-full bg-[#1C1C1E] border border-zinc-800/80 flex items-center justify-center text-[#F2879D] active:scale-90 transition-transform"
            >
              <Star size={20} />
            </button>
            <div
              className="w-12 h-12 rounded-[14px] border-[1.5px] flex-shrink-0 overflow-hidden shadow-sm relative transition-colors duration-300"
              style={{ borderColor: MOODS[partnerMood]?.color || "#52525B" }}
            >
              <img src={avatarOf(partnerName)} alt={partnerName || "Pareja"} className="w-full h-full object-cover" />
              <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-br-[12px] rounded-tl-lg border-2 border-[#121212] ${partnerOnline ? "bg-green-500" : "bg-zinc-600"}`} />
            </div>
          </div>
        </div>
      </header>

      <main className="px-5 flex-1 overflow-y-auto pb-28 custom-scrollbar">
        <div className="bg-[#1C1C1E] border border-zinc-800/80 rounded-2xl px-4 py-3 flex items-center gap-3 mb-5">
          <Search size={18} className="text-zinc-500 flex-shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar mensajes..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
          />
          {search && (
            <button onClick={() => setSearch("")} aria-label="Borrar búsqueda" className="text-zinc-500 active:scale-90 transition-transform">
              <X size={16} />
            </button>
          )}
        </div>

        <div className="space-y-3">
          {isSearching && (
            query.length < 2 ? (
              <p className="text-center text-zinc-500 text-sm py-8">Escribí al menos 2 letras para buscar.</p>
            ) : searching ? (
              <p className="text-center text-zinc-500 text-sm py-8">Buscando...</p>
            ) : results.length === 0 ? (
              <p className="text-center text-zinc-500 text-sm py-8">No se encontraron mensajes.</p>
            ) : (
              <>
                <p className="text-[11px] text-zinc-500 px-1">
                  {results.length} resultado{results.length === 1 ? "" : "s"}
                </p>
                {results.map((m) => {
                  const color = CHAT_COLORS[m.chat_id] || "#9D76C1";
                  const Icon = CHAT_ICONS[m.chat_id];
                  return (
                    <div
                      key={m.id}
                      onClick={() => openChat(m.chat_id)}
                      className="bg-[#1C1C1E] border border-zinc-800/80 rounded-2xl p-3 pl-0 flex items-center gap-3 shadow-sm relative overflow-hidden cursor-pointer active:scale-[0.98] active:bg-zinc-800/60 transition-all"
                    >
                      <div className="absolute left-0 top-0 bottom-0 w-1.5" style={{ backgroundColor: color }} />
                      <div
                        className="w-10 h-10 rounded-xl ml-4 flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: `${color}20`, color }}
                      >
                        {Icon && <Icon size={20} strokeWidth={1.5} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-center mb-0.5">
                          <span className={`text-lg truncate ${dancingFont.className}`} style={{ color }}>
                            {CHAT_TITLES[m.chat_id]}
                          </span>
                          <span className="text-[11px] text-zinc-500 flex-shrink-0 ml-2">
                            {formatPreviewTime(m.created_at)}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 line-clamp-2 break-words">
                          <span className="font-semibold text-zinc-300">{m.sender === currentUser ? "Vos" : nameOf(m.sender)}:</span>{" "}
                          {highlight(m.text, query)}
                        </p>
                      </div>
                      <ChevronRight size={18} className="text-zinc-600 mr-3 flex-shrink-0" />
                    </div>
                  );
                })}
              </>
            )
          )}

          {!isSearching && TOPIC_CHATS.map((key) => {
            const s = chatsSummary[key] || {};
            const color = CHAT_COLORS[key] || "#9D76C1";
            const Icon = CHAT_ICONS[key];
            const preview = formatPreviewText(s.lastMessage, currentUser, nameOf(partnerName));
            const lastIsMine = s.lastMessage?.sender === currentUser
              && !s.lastMessage.deleted
              && s.lastMessage.type !== "timeout_start"
              && s.lastMessage.type !== "timeout_end";

            return (
              <div
                key={key}
                onClick={() => openChat(key)}
                className="bg-[#1C1C1E] border border-zinc-800/80 rounded-2xl p-3 pl-0 flex items-center gap-3 shadow-sm relative overflow-hidden cursor-pointer active:scale-[0.98] active:bg-zinc-800/60 transition-all"
              >
                <div className="absolute left-0 top-0 bottom-0 w-1.5" style={{ backgroundColor: color }} />

                <div
                  className="w-14 h-14 rounded-2xl ml-4 flex items-center justify-center shadow-inner flex-shrink-0"
                  style={{ backgroundColor: `${color}20`, color }}
                >
                  {Icon && <Icon size={26} strokeWidth={1.5} />}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-center mb-0.5">
                    <h4 className={`text-xl text-white truncate flex items-center gap-1.5 ${dancingFont.className}`}>
                      {CHAT_TITLES[key]}
                      <Heart size={12} style={{ color }} />
                    </h4>
                    {s.lastMessage && (
                      <span className="text-[11px] text-zinc-500 flex-shrink-0 ml-2">
                        {formatPreviewTime(s.lastMessage.created_at)}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-zinc-400 truncate flex items-center gap-1">
                    {preview ? (
                      <>
                        <span className="truncate">
                          <span className="font-semibold text-zinc-300">{preview.who}:</span> {preview.text}
                        </span>
                        {lastIsMine && (
                          <span className={`flex-shrink-0 ml-1 ${s.lastMessage.read ? "text-[#F2879D]" : "text-zinc-500"}`}>
                            {s.lastMessage.read || s.lastMessage.delivered ? <CheckCheck size={12} /> : <Check size={12} />}
                          </span>
                        )}
                      </>
                    ) : (
                      "Aún no hay mensajes"
                    )}
                  </div>
                </div>

                <div className="mr-3 flex items-center justify-center w-6 flex-shrink-0">
                  {s.unreadCount > 0 ? (
                    <div className="min-w-[22px] h-[22px] px-1.5 bg-[#F2879D] text-black text-[11px] font-bold rounded-full flex items-center justify-center">
                      {s.unreadCount}
                    </div>
                  ) : (
                    <ChevronRight size={18} className="text-zinc-600" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}