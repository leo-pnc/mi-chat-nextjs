'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Check } from 'lucide-react';
import { MOODS } from '@/lib/config';

export default function MoodWheelModal({
  open,
  onClose,
  currentMood,
  currentUser,
  moodLabel,
  onSelectMood,
}) {
  const moodKeys = Object.keys(MOODS);
  const count = moodKeys.length;
  const stepAngle = 360 / count;

  const [selectedIndex, setSelectedIndex] = useState(
    Math.max(0, moodKeys.indexOf(currentMood))
  );
  const [rotation, setRotation] = useState(0); // rotación en grados de la rueda
  const isDragging = useRef(false);
  const lastAngle = useRef(0);
  const wheelRef = useRef(null);
  const rotationRef = useRef(0);

  // Sincronizar con el mood actual al abrir
  useEffect(() => {
    if (!open) return;
    const idx = Math.max(0, moodKeys.indexOf(currentMood));
    setSelectedIndex(idx);
    const targetRot = -idx * stepAngle;
    setRotation(targetRot);
    rotationRef.current = targetRot;
  }, [open, currentMood, stepAngle]);

  // Calcular qué ícono quedó arriba (12 en punto) según la rotación actual
  const updateSelectedFromRotation = (rot) => {
    const normalized = ((-rot % 360) + 360) % 360;
    const idx = Math.round(normalized / stepAngle) % count;
    if (idx !== selectedIndex) {
      setSelectedIndex(idx);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(12);
      }
    }
  };

  const getPointerAngle = (e) => {
    const rect = wheelRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(e.clientY - cy, e.clientX - cx) * 180) / Math.PI;
  };

  const handlePointerDown = (e) => {
    e.stopPropagation();
    isDragging.current = true;
    lastAngle.current = getPointerAngle(e);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (!isDragging.current) return;
    const currentAngle = getPointerAngle(e);
    let delta = currentAngle - lastAngle.current;

    // Corregir el salto de -180° a 180°
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    lastAngle.current = currentAngle;
    const nextRot = rotationRef.current + delta;
    rotationRef.current = nextRot;
    setRotation(nextRot);
    updateSelectedFromRotation(nextRot);
  };

  const handlePointerUp = () => {
    if (!isDragging.current) return;
    isDragging.current = false;

    // Encastrar (snap) al ícono más cercano
    const snappedIdx = Math.round(((-rotationRef.current % 360) + 360) % 360 / stepAngle) % count;
    const snappedRot = -Math.round(-rotationRef.current / stepAngle) * stepAngle;
    rotationRef.current = snappedRot;
    setRotation(snappedRot);
    setSelectedIndex(snappedIdx);
  };

  const jumpToIndex = (idx) => {
    const currentRot = rotationRef.current;
    // Ángulo objetivo normalizado entre 0 y 360
    const desiredMod = ((-idx * stepAngle) % 360 + 360) % 360;
    const currentMod = ((currentRot % 360) + 360) % 360;

    // Diferencia por el camino más corto (-180° a +180°)
    let delta = desiredMod - currentMod;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    const targetRot = currentRot + delta;
    rotationRef.current = targetRot;
    setRotation(targetRot);
    setSelectedIndex(idx);

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(15);
    }
  };

  if (!open) return null;

  const activeEmoji = moodKeys[selectedIndex] || moodKeys[0];
  const activeMood = MOODS[activeEmoji];
  const ActiveIcon = activeMood?.Icon;
  const activeColor = activeMood?.color || '#F2879D';
  const radius = 112; // distancia de los íconos al centro

  const handleConfirm = async () => {
    await onSelectMood(activeEmoji);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/55 backdrop-blur-xl animate-in fade-in duration-200 select-none px-6"
      onClick={onClose}
    >
      {/* Botón cerrar arriba a la derecha */}
      <button
        onClick={onClose}
        aria-label="Cerrar"
        className="absolute top-8 right-6 w-10 h-10 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-zinc-200 active:scale-90 transition-transform"
      >
        <X size={20} />
      </button>

      {/* Título sutil */}
      <div className="text-center mb-8 pointer-events-none">
        <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-400 font-semibold">
          ¿Cómo te sentís ahora?
        </p>
        <p className="text-xs text-zinc-500 mt-1">
          Deslizá la rueda o tocá un estado
        </p>
      </div>

      {/* Contenedor de la rueda */}
      <div
        className="relative flex items-center justify-center"
        style={{ width: 290, height: 290 }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Indicador fijo arriba (12 en punto) */}
        <div
          className="absolute -top-3 z-20 w-2.5 h-2.5 rounded-full transition-colors duration-300 shadow-[0_0_12px_currentColor]"
          style={{ backgroundColor: activeColor, color: activeColor }}
        />

        {/* Halo de color dinámico */}
        <div
          className="absolute inset-6 rounded-full blur-3xl opacity-25 pointer-events-none transition-colors duration-300"
          style={{ backgroundColor: activeColor }}
        />

        {/* Aro giratorio táctil */}
        <div
          ref={wheelRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="relative w-full h-full rounded-full border border-white/10 bg-white/[0.03] touch-none cursor-grab active:cursor-grabbing"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: isDragging.current ? 'none' : 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {moodKeys.map((emoji, idx) => {
            const MoodIcon = MOODS[emoji].Icon;
            const color = MOODS[emoji].color || '#A1A1AA';
            const angleDeg = idx * stepAngle - 90; // -90 para que el índice 0 arranque arriba
            const angleRad = (angleDeg * Math.PI) / 180;
            const x = Math.cos(angleRad) * radius;
            const y = Math.sin(angleRad) * radius;
            const isSelected = idx === selectedIndex;

            return (
              <button
                key={emoji}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  jumpToIndex(idx);
                }}
                className="absolute top-1/2 left-1/2 flex items-center justify-center rounded-full border transition-all duration-200"
                style={{
                  width: isSelected ? 48 : 40,
                  height: isSelected ? 48 : 40,
                  transform: `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${-rotation}deg)`,
                  backgroundColor: isSelected ? `${color}28` : 'rgba(24, 24, 27, 0.85)',
                  borderColor: isSelected ? color : 'rgba(255,255,255,0.12)',
                  color: isSelected ? color : '#A1A1AA',
                  boxShadow: isSelected ? `0 0 18px ${color}55` : 'none',
                }}
              >
                <MoodIcon size={isSelected ? 22 : 18} strokeWidth={isSelected ? 2.5 : 2} />
              </button>
            );
          })}
        </div>

        {/* Centro fijo: ícono seleccionado + nombre */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-16">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mb-2 transition-colors duration-300"
            style={{
              backgroundColor: `${activeColor}20`,
              color: activeColor,
              border: `1px solid ${activeColor}50`,
            }}
          >
            {ActiveIcon && <ActiveIcon size={28} strokeWidth={2.3} />}
          </div>
          <span
            className="text-base font-semibold tracking-wide transition-colors duration-300 leading-tight"
            style={{ color: activeColor }}
          >
            {moodLabel(currentUser, activeEmoji)}
          </span>
        </div>
      </div>

      {/* Botón confirmar */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          handleConfirm();
        }}
        className="mt-10 px-8 py-3.5 rounded-full font-semibold text-sm text-[#121212] flex items-center gap-2 shadow-lg active:scale-95 transition-all"
        style={{ backgroundColor: activeColor }}
      >
        <Check size={18} strokeWidth={2.6} />
        Guardar estado
      </button>
    </div>
  );
}