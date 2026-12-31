"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabaseClient";
import { ensureUserIdentity } from "@/lib/identity";
import { Heart, Copy, Check, ArrowRight, Loader2, User } from "lucide-react";
import { Dancing_Script } from 'next/font/google';

const dancingFont = Dancing_Script({ subsets: ['latin'], weight: ['400', '700'] });

export default function SalaEsperaPage() {
  const router = useRouter();
  
  const [isLoading, setIsLoading] = useState(true);
  const [myCode, setMyCode] = useState("");
  const [copied, setCopied] = useState(false);
  
  const [needsName, setNeedsName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [isSavingName, setIsSavingName] = useState(false);

  const [joinNameInput, setJoinNameInput] = useState("");
  const [partnerCodeInput, setPartnerCodeInput] = useState("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [account, setAccount] = useState(null);
  const userIdRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    let intervalId = null;

    const verificarEstado = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          if (isMounted) router.push("/");
          return;
        }
        if (isMounted) {
          setAccount({ email: session.user.email });
          userIdRef.current = session.user.id;
        }

        // Antes de armar el espacio, necesitamos sus datos personales (nombre, apellido, DNI y nacimiento)
        const personal = await ensureUserIdentity(session.user);
        if (!personal.complete) {
          if (isMounted) router.replace(personal.reason ? `/completar-perfil?motivo=${personal.reason}` : "/completar-perfil");
          return;
        }

        const { data: estado, error } = await supabase.rpc('my_couple');
        if (error) throw error;

        const inviteCode = estado?.invite_code;
        const coupleId = estado?.couple_id;
        
        // Si su pareja ya se unió (son 2 en el espacio), pasan al menú de inmediato
        if (coupleId && estado?.members >= 2) {
          if (isMounted) router.push("/menu");
          return;
        }

        if (inviteCode) {
          if (isMounted) setMyCode(inviteCode);
        } else if (isMounted && !myCode) {
          const metadataName = personal.firstName;
          if (metadataName) {
            await generarCodigo(metadataName);
          } else {
            setNeedsName(true);
          }
        }
      } catch (error) {
        console.error("Error verificando estado de pareja:", error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    verificarEstado();

    // POLLING PROFESIONAL: Consultamos cada 3 segundos para asegurar que el Usuario B salte al menú automáticamente
    intervalId = setInterval(verificarEstado, 3000);

    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [router, myCode]);

  // Si en esta misma pantalla cambia la cuenta (otra pestaña, otro login), mostramos el código de la cuenta nueva
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") {
        router.push("/");
        return;
      }
      if (session && userIdRef.current && session.user.id !== userIdRef.current) {
        userIdRef.current = session.user.id;
        setAccount({ email: session.user.email });
        setMyCode("");
        setNeedsName(false);
        setErrorMsg("");
      }
    });
    return () => subscription.unsubscribe();
  }, [router]);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    router.replace("/");
  };

  const generarCodigo = async (nombre) => {
    try {
      setIsSavingName(true);
      setErrorMsg("");
      
      const { data: respuesta, error } = await supabase.rpc('create_couple', { 
        p_display_name: nombre 
      });

      if (error) throw error;
      
      const codigoReal = respuesta?.invite_code;
      
      if (codigoReal) {
        setMyCode(codigoReal);
        setNeedsName(false);
      } else {
        throw new Error("La base de datos no devolvió el código.");
      }
      
    } catch (error) {
      console.error("Error generando código:", error);
      setErrorMsg("No pudimos generar tu código: " + (error.message || "Error"));
    } finally {
      setIsSavingName(false);
    }
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    await generarCodigo(nameInput.trim());
  };

  const handleConnect = async (e) => {
    e.preventDefault();
    if (partnerCodeInput.trim() === myCode) {
      setErrorMsg("Ese es tu propio código. Si estás en el otro dispositivo, tocá «Usar otra cuenta» y entrá con la cuenta de tu pareja.");
      return;
    }

    setIsConnecting(true);
    setErrorMsg("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const defaultName = session?.user?.user_metadata?.first_name;
      const finalName = joinNameInput.trim() || defaultName;

      if (!finalName) {
        setErrorMsg("Por favor, ingresá tu nombre para unirte.");
        setIsConnecting(false);
        return;
      }

      const { data: resultado, error } = await supabase.rpc('join_couple', { 
        p_code: partnerCodeInput.trim().toUpperCase(),
        p_display_name: finalName
      });

      if (error) throw error;

      if (resultado?.error) {
        setErrorMsg(String(resultado.error));
        setIsConnecting(false);
        return;
      }

      // ¡Conectados con éxito!
      router.push("/menu");

    } catch (error) {
      console.error("Error al conectar:", error);
      const msg = String(error?.message || "");
      if (msg.includes("invalid_code")) setErrorMsg("Ese código no existe. Revisalo con tu pareja.");
      else if (msg.includes("couple_full")) setErrorMsg("Ese espacio ya tiene a sus dos personas.");
      else if (msg.includes("already_in_couple")) setErrorMsg("Tu cuenta ya está vinculada con otra persona.");
      else setErrorMsg("Hubo un problema al vincular. Probá de nuevo.");
    } finally {
      setIsConnecting(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(myCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#121212] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#F2879D]" size={32} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#121212] flex flex-col relative overflow-y-auto font-sans text-zinc-200 pb-10">
      <header className="flex justify-between items-center px-6 pt-10 pb-4 relative z-10">
        <div className="flex items-center">
          <h1 className={`text-[38px] text-[#FDF2F2] tracking-wide font-normal leading-none mt-1 ${dancingFont.className}`}>
            Tecito
          </h1>
          <Heart size={24} strokeWidth={2.5} className="text-[#F2879D] ml-2 mt-1" fill="transparent" />
        </div>

        {account && (
          <div className="text-right">
            <p className="text-[10px] text-zinc-500 leading-tight">Sesión iniciada como</p>
            <p className="text-xs text-zinc-300 max-w-[160px] truncate">{account.email}</p>
            <button onClick={handleSignOut} className="text-[11px] text-[#F2879D] underline underline-offset-2 mt-0.5">
              Usar otra cuenta
            </button>
          </div>
        )}
      </header>

      <div className="flex-1 flex flex-col px-6 pt-6 relative z-10">
        
        {needsName ? (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 mt-10">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-[#1A1A1A] rounded-full flex items-center justify-center mx-auto mb-4 border border-zinc-800">
                <User size={28} className="text-[#F2879D]" />
              </div>
              <h2 className="text-2xl font-semibold text-white mb-2">¿Cómo te llamás?</h2>
              <p className="text-sm text-zinc-400 font-light px-4">
                Necesitamos saber tu nombre para configurar su espacio.
              </p>
            </div>

            <form onSubmit={handleSaveName} className="space-y-6">
              {errorMsg && <p className="text-xs text-red-400 text-center font-medium bg-red-500/10 p-3 rounded-xl border border-red-500/20">{errorMsg}</p>}
              <input 
                type="text" 
                placeholder="Tu nombre (ej: Estefi)"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full bg-[#1A1A1A]/80 border border-zinc-800/80 text-white text-center text-lg rounded-2xl py-4 focus:outline-none focus:border-[#F2879D] transition-colors"
                required
              />
              <button 
                type="submit"
                disabled={isSavingName || !nameInput.trim()}
                className="w-full bg-gradient-to-r from-[#F497A9] to-[#F2879D] text-black font-semibold rounded-full py-4 flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {isSavingName ? <><Loader2 className="animate-spin" size={20} /> Guardando...</> : <>Continuar <ArrowRight size={18} /></>}
              </button>
            </form>
          </div>
        ) : (
          <>
            <div className="text-center mb-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="w-16 h-16 bg-[#1A1A1A] rounded-full flex items-center justify-center mx-auto mb-4 border border-zinc-800 shadow-[0_0_20px_rgba(242,135,157,0.1)]">
                <Heart size={28} className="text-[#F2879D]" fill="#F2879D" />
              </div>
              <h2 className="text-2xl font-semibold text-white mb-2">Conectá con tu pareja</h2>
              <p className="text-sm text-zinc-400 font-light px-4">
                Compartile tu código o ingresá el suyo para unirse.
              </p>
            </div>

            <div className="bg-[#1A1A1A]/80 border border-zinc-800/80 rounded-3xl p-6 mb-6 relative overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-700 delay-150">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#F497A9] to-[#F2879D]"></div>
              <p className="text-[11px] uppercase tracking-widest text-zinc-500 font-semibold mb-3 text-center">Compartile este código</p>
              
              <div className="flex items-center justify-between bg-[#121212] border border-zinc-800 rounded-2xl p-4">
                <span className="text-3xl font-mono tracking-[0.2em] text-white font-bold ml-2">
                  {myCode}
                </span>
                <button 
                  onClick={copyToClipboard}
                  className={`p-3 rounded-xl transition-all duration-300 flex items-center justify-center ${copied ? 'bg-green-500/20 text-green-400' : 'bg-[#1C1C1E] text-zinc-400 hover:text-white border border-zinc-800'}`}
                >
                  {copied ? <Check size={20} /> : <Copy size={20} />}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-4 my-4 animate-in fade-in duration-700 delay-300">
              <div className="h-px bg-zinc-800 flex-1"></div>
              <span className="text-zinc-600 text-xs font-medium">O INGRESÁ EL SUYO</span>
              <div className="h-px bg-zinc-800 flex-1"></div>
            </div>

            <form onSubmit={handleConnect} className="animate-in fade-in slide-in-from-bottom-6 duration-700 delay-500 space-y-4">
              {errorMsg && <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 mb-2"><p className="text-xs text-red-400 text-center font-medium">{errorMsg}</p></div>}
              
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Tu nombre (ej: Leo)"
                  value={joinNameInput}
                  onChange={(e) => {setJoinNameInput(e.target.value); setErrorMsg("");}}
                  className="w-full bg-[#1A1A1A]/80 border border-zinc-800/80 text-white text-center text-sm rounded-2xl py-3.5 focus:outline-none focus:border-[#F2879D] transition-colors placeholder:text-zinc-600"
                />
              </div>

              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Código de tu pareja (Ej: AB89XQ)"
                  value={partnerCodeInput}
                  onChange={(e) => {setPartnerCodeInput(e.target.value.toUpperCase()); setErrorMsg("");}}
                  maxLength={6}
                  className="w-full bg-[#1A1A1A]/80 border border-zinc-800/80 text-white font-mono text-center tracking-[0.2em] text-lg rounded-2xl py-4 focus:outline-none focus:border-[#F2879D] transition-colors placeholder:text-zinc-700"
                  required
                />
              </div>

              <button 
                type="submit"
                disabled={isConnecting || partnerCodeInput.length < 6}
                className="w-full bg-gradient-to-r from-[#F497A9] to-[#F2879D] text-black font-semibold rounded-full py-4 flex items-center justify-center gap-2 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {isConnecting ? <><Loader2 className="animate-spin" size={20} /> Conectando...</> : <>Vincular cuentas <ArrowRight size={18} /></>}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}