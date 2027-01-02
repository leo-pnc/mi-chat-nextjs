'use client';
// Estado y acciones compartidas por todas las pantallas de Configuración.
import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from './supabaseClient';
import { getPartnerName } from './config';
import { useProfiles, prepareImage, forgetSignedUrl } from './profiles';
import { getIdentityOrRedirect } from './identity';

export function useSettings() {
  const router = useRouter();

  const [currentUser, setCurrentUser] = useState(null);
  const [userId, setUserId] = useState(null);
  const [email, setEmail] = useState(null);
  const [coupleId, setCoupleId] = useState(null);
  const [connectedSince, setConnectedSince] = useState(null);
  const [isCreator, setIsCreator] = useState(false);

  const partnerName = currentUser ? getPartnerName(currentUser) : null;
  const profiles = useProfiles(currentUser);
  const { ready, me, couple, reload } = profiles;

  const [form, setForm] = useState(null);
  const hydrated = useRef(false);
  const [anniversary, setAnniversary] = useState('');

  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBg, setUploadingBg] = useState(false);

  const flash = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 1800);
  }, []);

  // Sesión + identidad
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
      setUserId(identity.userId);
      setEmail(session.user.email);
      setCoupleId(identity.coupleId);
      setConnectedSince(identity.connectedSince);
      supabase.rpc('is_creator').then(({ data }) => setIsCreator(data === true));
    })();
  }, [router]);

  // Cargamos el formulario una sola vez, cuando llegan los datos
  useEffect(() => {
    if (!ready || !me || hydrated.current) return;
    hydrated.current = true;
    setForm({
      my_nickname: me.my_nickname || '',
      partner_nickname: me.partner_nickname || '',
      mood_labels: me.mood_labels || {},
      default_surprise: me.default_surprise,
      counter_format: me.counter_format,
      notif_plans: me.notif_plans,
      notif_reminders: me.notif_reminders,
      notif_mood: me.notif_mood,
      chat_sound: me.chat_sound,
      accent: me.accent,
      avatar_path: me.avatar_path,
      chat_bg_path: me.chat_bg_path,
    });
  }, [ready, me]);

  useEffect(() => {
    setAnniversary(couple?.anniversary || '');
  }, [couple]);

  // Guarda cambios de MI perfil
  async function save(patch) {
    setForm((f) => ({ ...f, ...patch }));
    const { error } = await supabase
      .from('profiles')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('user_name', currentUser);
    if (error) {
      console.error('Error guardando configuración:', error.message);
      flash('No se pudo guardar');
      return false;
    }
    flash('Guardado ✓');
    return true;
  }

  // Fecha de aniversario (compartida por los dos)
  async function saveAnniversary(value) {
    setAnniversary(value);
    if (!value) return;
    const { error } = await supabase
      .from('couple_settings')
      .upsert({ couple_id: coupleId, anniversary: value, updated_at: new Date().toISOString() }, { onConflict: 'couple_id' });
    if (error) {
      console.error('Error guardando aniversario:', error.message);
      flash('No se pudo guardar');
      return;
    }
    flash('Guardado ✓');
    reload();
  }

  // Sube la foto de perfil (kind = 'avatar') o el fondo del chat (kind = 'bg')
  async function uploadImage(file, kind) {
    const isAvatar = kind === 'avatar';
    const setBusy = isAvatar ? setUploadingAvatar : setUploadingBg;
    const field = isAvatar ? 'avatar_path' : 'chat_bg_path';
    setBusy(true);
    try {
      const blob = await prepareImage(file, isAvatar ? { maxSize: 512, square: true } : { maxSize: 1200 });
      const { data: { user } } = await supabase.auth.getUser();
      const path = `${user.id}/${isAvatar ? 'avatar' : 'chatbg'}-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg' });
      if (upErr) throw upErr;
      const oldPath = form[field];
      const ok = await save({ [field]: path });
      if (ok && oldPath) {
        await supabase.storage.from('photos').remove([oldPath]);
        forgetSignedUrl(oldPath);
      }
      await reload();
    } catch (err) {
      console.error('Error subiendo imagen:', err?.message || err);
      flash('No se pudo subir la foto');
    }
    setBusy(false);
  }

  function onPickImage(e, kind) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && file.type.startsWith('image/')) uploadImage(file, kind);
  }

  async function removeChatBg() {
    const oldPath = form.chat_bg_path;
    const ok = await save({ chat_bg_path: null });
    if (ok && oldPath) {
      await supabase.storage.from('photos').remove([oldPath]);
      forgetSignedUrl(oldPath);
    }
    reload();
  }

  return {
    router,
    // quién soy / con quién estoy
    currentUser, userId, email, coupleId, connectedSince, isCreator, partnerName,
    // perfiles (apodos, avatares, fondo)
    ...profiles,
    // formulario de MI perfil
    form, setForm, save, loading: !currentUser || !form,
    // aniversario
    anniversary, saveAnniversary,
    // avisos en pantalla
    toast, flash,
    // imágenes
    uploadingAvatar, uploadingBg, onPickImage, removeChatBg,
  };
}
