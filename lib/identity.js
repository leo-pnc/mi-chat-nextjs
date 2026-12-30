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

// Para las pantallas internas: si no hay sesión va al login, y si todavía no
// está vinculado/a con su pareja va a la sala de espera. Devuelve null si redirigió.
export async function getIdentityOrRedirect(router) {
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
