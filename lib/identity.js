// Identidad de la persona que usa la app: quién es y con quién está en pareja.
// Sale de las tablas couples / couple_members (vía la función my_couple),
// no de datos que se puedan editar desde el navegador.
import { supabase } from './supabaseClient';
import { setKnownPartner } from './config';

// Devuelve { status, userId, name, partnerName, coupleId, inviteCode, members }
// status: 'no-session' | 'no-couple' | 'waiting' (todavía sola) | 'ok' | 'error'
export async function loadIdentity() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return { status: 'no-session' };

  const { data, error } = await supabase.rpc('my_couple');
  if (error) {
    console.error('Error leyendo la pareja:', error.message);
    return { status: 'error', userId: session.user.id };
  }
  if (!data) return { status: 'no-couple', userId: session.user.id };

  const identity = {
    userId: session.user.id,
    name: data.display_name,
    partnerName: data.partner_display_name || null,
    coupleId: data.couple_id,
    inviteCode: data.invite_code,
    members: data.members,
    connectedSince: data.connected_since || null,
    partnerUserId: data.partner_user_id || null,
  };

  if (identity.members < 2 || !identity.partnerName) return { status: 'waiting', ...identity };

  setKnownPartner(identity.partnerName);
  return { status: 'ok', ...identity };
}

// Datos personales (nombre, apellido, DNI, nacimiento): se guardan en user_identity.
// Si la cuenta se registró por mail, los datos viajan en los metadatos del registro y se pasan acá.
let identityCache = null;

export function clearIdentityCache() {
  identityCache = null;
}

function ddmmyyyyToIso(value) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value || '');
  return m ? `${m[3]}-${m[2]}-${m[1]}` : null;
}

// Devuelve { complete, firstName?, reason? }
export async function ensureUserIdentity(user) {
  if (identityCache && identityCache.userId === user.id) return identityCache;

  const { data } = await supabase.from('user_identity').select('first_name').maybeSingle();
  if (data) {
    identityCache = { userId: user.id, complete: true, firstName: data.first_name };
    return identityCache;
  }

  const md = user.user_metadata || {};
  const birthIso = ddmmyyyyToIso(md.birth_date);
  if (md.first_name && md.last_name && md.dni && birthIso) {
    const { error } = await supabase.from('user_identity').insert({
      first_name: String(md.first_name).trim(),
      last_name: String(md.last_name).trim(),
      dni: String(md.dni).replace(/\D/g, ''),
      birth_date: birthIso,
    });
    if (!error) {
      // El DNI y la fecha ya quedaron guardados aparte: los sacamos de los metadatos
      await supabase.auth.updateUser({ data: { dni: null, birth_date: null } });
      identityCache = { userId: user.id, complete: true, firstName: String(md.first_name).trim() };
      return identityCache;
    }
    return { complete: false, reason: error.code === '23505' ? 'dni' : 'error' };
  }

  return { complete: false };
}

// Para las pantallas internas: si no hay sesión va al login, si faltan sus datos personales
// va a completarlos, y si todavía no está vinculado/a con su pareja va a la sala de espera.
// Devuelve null si redirigió.
export async function getIdentityOrRedirect(router) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    router.push('/');
    return null;
  }
  const personal = await ensureUserIdentity(session.user);
  if (!personal.complete) {
    router.push(personal.reason ? `/completar-perfil?motivo=${personal.reason}` : '/completar-perfil');
    return null;
  }

  const identity = await loadIdentity();
  if (identity.status === 'no-session') {
    router.push('/');
    return null;
  }
  if (identity.status === 'no-couple' || identity.status === 'waiting') {
    router.push('/sala-espera');
    return null;
  }
  if (identity.status === 'error') return null;
  return identity;
}
