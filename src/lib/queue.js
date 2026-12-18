import { supabase } from './supabase';

export async function getPersistedQueue() {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) return [];

  const { data, error } = await supabase
    .from('playback_queue')
    .select('position, track_id, provider, provider_track_id, track_snapshot')
    .eq('user_id', userData.user.id)
    .order('position', { ascending: true });
  if (error) throw error;
  if (!Array.isArray(data)) {
    throw new Error('Playback queue returned an invalid result.');
  }

  return data
    .map((row) => row.track_snapshot)
    .filter((track) => track && typeof track === 'object');
}

export async function persistQueue(queue) {
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) throw userError;
  if (!userData.user) return;
  if (!Array.isArray(queue)) {
    throw new Error('Queue must be an array.');
  }

  const { error: deleteError } = await supabase
    .from('playback_queue')
    .delete()
    .eq('user_id', userData.user.id);
  if (deleteError) throw deleteError;

  if (queue.length === 0) return;

  const rows = queue.map((track, position) => ({
    user_id: userData.user.id,
    position,
    track_id: String(track.id ?? track.providerTrackId ?? position).slice(0, 200),
    provider: track.audioProvider ?? null,
    provider_track_id: track.providerTrackId ?? track.audiusId ?? null,
    track_snapshot: track,
  }));

  const { error: insertError } = await supabase
    .from('playback_queue')
    .insert(rows);
  if (insertError) throw insertError;
}
