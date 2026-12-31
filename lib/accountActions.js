// Acciones de cuenta que necesitan limpiar archivos y avisos antes de borrar datos
import { supabase } from './supabaseClient';

// Borra los archivos de Storage de la pareja (fotos, avatares y fondos de chat)
// y todo lo que haya en la carpeta propia. Devuelve cuántos archivos intentó borrar.
export async function removeCoupleFiles(userId) {
  const paths = new Set();

  const { data: photoRows } = await supabase.from('photos').select('path');
  (photoRows || []).forEach((r) => r.path && paths.add(r.path));

  const { data: profileRows } = await supabase.from('profiles').select('avatar_path, chat_bg_path');
  (profileRows || []).forEach((r) => {
    if (r.avatar_path) paths.add(r.avatar_path);
    if (r.chat_bg_path) paths.add(r.chat_bg_path);
  });

  if (userId) {
    const { data: own } = await supabase.storage.from('photos').list(userId, { limit: 1000 });
    (own || []).forEach((f) => f.name && paths.add(`${userId}/${f.name}`));
  }

  const all = [...paths];
  for (let i = 0; i < all.length; i += 100) {
    await supabase.storage.from('photos').remove(all.slice(i, i + 100));
  }
  return all.length;
}

// Este dispositivo deja de recibir avisos push
export async function unsubscribeThisDevice() {
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
    }
  } catch (err) {
    console.error('No se pudo quitar la suscripción push:', err?.message || err);
  }
}
