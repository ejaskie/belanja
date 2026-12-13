import { supabase, isSupabaseConfigured } from '../lib/supabase';

const ACCENTS = ['terracotta', 'sage', 'cobalt', 'ochre'];

export function sanitizeUsername(raw) {
  return (raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 24);
}

function buildMonogram(name, username) {
  const clean = (name || username || 'CV').trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export async function getActiveSession() {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export function subscribeAuthChanges(callback) {
  if (!isSupabaseConfigured || !supabase) {
    return () => {};
  }
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => subscription.unsubscribe();
}

export async function fetchCreatorByUserId(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return null;
  const { data, error } = await supabase
    .from('creators')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function createCreatorProfile({
  userId,
  username,
  name,
  role,
  bio,
}) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase belum dikonfigurasi di .env');
  }

  const cleanUsername = sanitizeUsername(username);
  if (cleanUsername.length < 3) {
    throw new Error('Username minimal 3 karakter (huruf kecil, angka, atau _).');
  }

  // Cek apakah username sudah dipakai orang lain
  const { data: existing } = await supabase
    .from('creators')
    .select('username')
    .eq('username', cleanUsername)
    .maybeSingle();

  if (existing) {
    throw new Error(`Username @${cleanUsername} sudah digunakan kreator lain.`);
  }

  const accent = ACCENTS[cleanUsername.length % ACCENTS.length];
  const payload = {
    user_id: userId,
    username: cleanUsername,
    name: name.trim() || cleanUsername,
    role: role.trim() || 'Digital Creator',
    bio:
      bio?.trim() ||
      `Etalase resmi @${cleanUsername} di belanja.cv untuk produk dan aset digital.`,
    verified: false,
    monogram: buildMonogram(name, cleanUsername),
    accent,
    links: [],
  };

  const { data, error } = await supabase
    .from('creators')
    .insert(payload)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function signUpCreator({ email, password, username, name, role }) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Konfigurasi Supabase belum terpasang di file .env.');
  }

  const cleanUsername = sanitizeUsername(username);
  if (cleanUsername.length < 3) {
    throw new Error('Username minimal 3 karakter (huruf kecil, angka, atau _).');
  }

  // Cek ketersediaan username sebelum mendaftar
  const { data: existing } = await supabase
    .from('creators')
    .select('username')
    .eq('username', cleanUsername)
    .maybeSingle();

  if (existing) {
    throw new Error(`Username @${cleanUsername} sudah dipakai. Pilih username lain.`);
  }

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        username: cleanUsername,
        name: name.trim(),
        role: role.trim() || 'Digital Creator',
      },
    },
  });

  if (error) throw error;

  // Jika session langsung aktif (tanpa konfirmasi email), langsung buat profil etalase
  let creatorProfile = null;
  if (data.session && data.user) {
    creatorProfile = await createCreatorProfile({
      userId: data.user.id,
      username: cleanUsername,
      name: name.trim(),
      role: role.trim() || 'Digital Creator',
    });
  }

  return {
    session: data.session,
    user: data.user,
    creatorProfile,
    needsEmailConfirmation: !data.session,
  };
}

export async function signInCreator({ email, password }) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Konfigurasi Supabase belum terpasang di file .env.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) throw error;

  let creatorProfile = await fetchCreatorByUserId(data.user.id);

  // Jika profil kreator belum ada tapi metadata saat daftar tersedia, buat otomatis
  if (!creatorProfile && data.user.user_metadata?.username) {
    try {
      creatorProfile = await createCreatorProfile({
        userId: data.user.id,
        username: data.user.user_metadata.username,
        name: data.user.user_metadata.name || data.user.user_metadata.username,
        role: data.user.user_metadata.role || 'Digital Creator',
      });
    } catch {
      // Abaikan jika username bentrok; user akan diminta isi username baru di Studio
    }
  }

  return {
    session: data.session,
    user: data.user,
    creatorProfile,
  };
}

export async function signOutCreator() {
  if (!isSupabaseConfigured || !supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}