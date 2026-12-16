import { supabase } from './supabase';

const PROFILE_AVATAR_BUCKET = 'profile-avatars';
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
const AVATAR_URL_TTL_SECONDS = 60 * 60;
const PROFILE_COLUMNS =
  'id, display_name, username, avatar_url, preferences, created_at, updated_at';

function assertUserId(userId) {
  if (!userId) {
    throw new Error('A signed-in user is required for profile access.');
  }
}

async function getAvatarDisplayUrl(avatarPath) {
  if (!avatarPath) return null;
  if (/^https?:\/\//i.test(avatarPath)) return avatarPath;

  const { data, error } = await supabase.storage
    .from(PROFILE_AVATAR_BUCKET)
    .createSignedUrl(avatarPath, AVATAR_URL_TTL_SECONDS);

  if (error) throw error;
  return data.signedUrl;
}

export async function getProfile(userId) {
  assertUserId(userId);

  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', userId)
    .single();

  if (error) throw error;

  return {
    ...data,
    avatarDisplayUrl: await getAvatarDisplayUrl(data.avatar_url),
  };
}

export async function updateProfile(userId, updates) {
  assertUserId(userId);

  const values = {};
  if (Object.hasOwn(updates, 'displayName')) {
    const displayName = updates.displayName.trim();
    if (!displayName || displayName.length > 80) {
      throw new Error('Display name must be between 1 and 80 characters.');
    }
    values.display_name = displayName;
  }

  if (Object.hasOwn(updates, 'username')) {
    const username = updates.username.trim().toLowerCase();
    if (username && !/^[a-z0-9_]{3,30}$/.test(username)) {
      throw new Error('Username must be 3–30 letters, numbers, or underscores.');
    }
    values.username = username || null;
  }

  if (Object.hasOwn(updates, 'preferences')) {
    const preferences = updates.preferences;
    if (!preferences || typeof preferences !== 'object' || Array.isArray(preferences)) {
      throw new Error('Profile preferences must be an object.');
    }
    values.preferences = preferences;
  }

  if (Object.keys(values).length === 0) {
    throw new Error('No profile changes were provided.');
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(values)
    .eq('id', userId)
    .select(PROFILE_COLUMNS)
    .single();

  if (error) throw error;
  return data;
}

export async function uploadProfileAvatar(userId, asset) {
  assertUserId(userId);
  if (!asset?.uri) {
    throw new Error('Choose an image before uploading.');
  }

  const response = await fetch(asset.uri);
  if (!response.ok) {
    throw new Error('The selected image could not be read.');
  }

  const mimeType = (
    asset.mimeType ??
    response.headers.get('content-type') ??
    ''
  )
    .split(';')[0]
    .toLowerCase();

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
    throw new Error('Choose a JPEG, PNG, or WebP image.');
  }

  const file = await response.arrayBuffer();
  if (file.byteLength === 0 || file.byteLength > AVATAR_MAX_BYTES) {
    throw new Error('Profile images must be smaller than 5 MB.');
  }

  const avatarPath = `${userId}/avatar`;
  const { error: uploadError } = await supabase.storage
    .from(PROFILE_AVATAR_BUCKET)
    .upload(avatarPath, file, {
      contentType: mimeType,
      cacheControl: '3600',
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ avatar_url: avatarPath })
    .eq('id', userId);

  if (profileError) throw profileError;
  return getAvatarDisplayUrl(avatarPath);
}
