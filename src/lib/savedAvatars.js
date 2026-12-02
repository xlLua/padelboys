import { supabase } from './supabaseClient.js'

// A player's private list of saved avatars (saved_avatars table). RLS limits
// every call to the signed-in player's own rows, so nobody else's show up.

export const SAVED_AVATAR_LIMIT = 24

export async function listSavedAvatars(playerId) {
  const { data, error } = await supabase
    .from('saved_avatars')
    .select('id, avatar, created_at')
    .eq('player_id', playerId)
    .order('created_at', { ascending: false })
  if (error) {
    console.error('failed to load saved avatars', error)
    return null
  }
  return data ?? []
}

// Returns the new row, 'duplicate' if this exact drawing is already saved,
// 'full' at the limit, or null on any other failure.
export async function saveAvatar(playerId, avatar) {
  const { data, error } = await supabase
    .from('saved_avatars')
    .insert({ player_id: playerId, avatar })
    .select('id, avatar, created_at')
    .single()
  if (error) {
    if (error.code === '23505') return 'duplicate'
    if (error.code === '23514') return 'full'
    console.error('failed to save avatar', error)
    return null
  }
  return data
}

export async function deleteSavedAvatar(id) {
  const { error } = await supabase.from('saved_avatars').delete().eq('id', id)
  if (error) {
    console.error('failed to delete saved avatar', error)
    return false
  }
  return true
}
