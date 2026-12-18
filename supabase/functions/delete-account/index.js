import { createClient } from 'npm:@supabase/supabase-js@2.120.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const authorization = request.headers.get('authorization');

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Account deletion is not configured.' }, 503);
  }
  if (!authorization?.startsWith('Bearer ')) {
    return jsonResponse({ error: 'A valid session is required.' }, 401);
  }

  try {
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    const accessToken = authorization.slice('Bearer '.length);
    const { data, error: userError } = await admin.auth.getUser(accessToken);

    if (userError || !data.user) {
      return jsonResponse({ error: 'The current session is invalid.' }, 401);
    }

    const profileAvatarPath = `${data.user.id}/avatar`;
    const { error: avatarError } = await admin.storage
      .from('profile-avatars')
      .remove([profileAvatarPath]);
    if (avatarError) throw avatarError;

    const playlistCoverBucket = admin.storage.from('playlist-covers');
    const removePlaylistCovers = async (prefix = '', collected = []) => {
      const { data: entries, error: listError } = await playlistCoverBucket.list(
        prefix,
        { limit: 1000, offset: 0 }
      );
      if (listError) throw listError;
      for (const entry of entries ?? []) {
        const nextPath = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.id == null) {
          await removePlaylistCovers(nextPath, collected);
        } else {
          collected.push(nextPath);
        }
      }
      return collected;
    };
    const playlistCoverPaths = await removePlaylistCovers(data.user.id);
    if (playlistCoverPaths.length > 0) {
      const { error: coverError } =
        await playlistCoverBucket.remove(playlistCoverPaths);
      if (coverError) throw coverError;
    }

    const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id);
    if (deleteError) {
      return jsonResponse({ error: 'Could not delete the account.' }, 500);
    }

    return jsonResponse({ deleted: true });
  } catch {
    return jsonResponse({ error: 'Account deletion failed.' }, 500);
  }
});
