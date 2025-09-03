// src/utils/friendsUtils.ts
import { supabase } from '../lib/supabase';

export interface Friend {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

export interface FriendRequest {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  requester?: Friend;
  addressee?: Friend;
}

export interface FriendshipData {
  friends: Friend[];
  incomingRequests: FriendRequest[];
  outgoingRequests: FriendRequest[];
}

/**
 * Get all friends for a user (accepted friendships only)
 */
export const getFriends = async (userId: string): Promise<Friend[]> => {
  const { data, error } = await supabase
    .from('friendships')
    .select(`
      id,
      requester:users!friendships_requester_id_fkey(id, first_name, last_name, email),
      addressee:users!friendships_addressee_id_fkey(id, first_name, last_name, email)
    `)
    .eq('status', 'accepted')
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);

  if (error) {
    console.error('Error fetching friends:', error);
    throw error;
  }

  // Extract the friend (not the current user) from each friendship
  return data?.map(friendship => {
    return friendship.requester.id === userId 
      ? friendship.addressee 
      : friendship.requester;
  }) || [];
};

/**
 * Get pending friend requests sent to a user
 */
export const getIncomingFriendRequests = async (userId: string): Promise<FriendRequest[]> => {
  const { data, error } = await supabase
    .from('friendships')
    .select(`
      id,
      requester_id,
      addressee_id,
      status,
      created_at,
      requester:users!friendships_requester_id_fkey(id, first_name, last_name, email)
    `)
    .eq('addressee_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching incoming requests:', error);
    throw error;
  }

  return data || [];
};

/**
 * Get pending friend requests sent by a user
 */
export const getOutgoingFriendRequests = async (userId: string): Promise<FriendRequest[]> => {
  const { data, error } = await supabase
    .from('friendships')
    .select(`
      id,
      requester_id,
      addressee_id,
      status,
      created_at,
      addressee:users!friendships_addressee_id_fkey(id, first_name, last_name, email)
    `)
    .eq('requester_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching outgoing requests:', error);
    throw error;
  }

  return data || [];
};

/**
 * Send a friend request to another user by email
 */
export const sendFriendRequest = async (fromUserId: string, toEmail: string): Promise<{ success: boolean; message: string; targetUser?: Friend }> => {
  try {
    // Check if target user exists
    const { data: targetUser, error: userError } = await supabase
      .from('users')
      .select('id, first_name, last_name, email')
      .eq('email', toEmail.toLowerCase())
      .single();

    if (userError || !targetUser) {
      return { success: false, message: 'No user found with that email address' };
    }

    if (targetUser.id === fromUserId) {
      return { success: false, message: 'You cannot send a friend request to yourself' };
    }

    // Check if friendship already exists
    const { data: existingFriendship } = await supabase
      .from('friendships')
      .select('id, status')
      .or(`and(requester_id.eq.${fromUserId},addressee_id.eq.${targetUser.id}),and(requester_id.eq.${targetUser.id},addressee_id.eq.${fromUserId})`)
      .single();

    if (existingFriendship) {
      if (existingFriendship.status === 'accepted') {
        return { success: false, message: 'You are already friends with this user' };
      } else if (existingFriendship.status === 'pending') {
        return { success: false, message: 'A friend request is already pending with this user' };
      }
    }

    // Create friendship request
    const { error: insertError } = await supabase
      .from('friendships')
      .insert({
        requester_id: fromUserId,
        addressee_id: targetUser.id,
        status: 'pending'
      });

    if (insertError) throw insertError;

    return { 
      success: true, 
      message: `Friend request sent to ${targetUser.first_name} ${targetUser.last_name}`,
      targetUser 
    };

  } catch (error) {
    console.error('Error sending friend request:', error);
    return { success: false, message: 'Failed to send friend request. Please try again.' };
  }
};

/**
 * Accept or decline a friend request
 */
export const respondToFriendRequest = async (requestId: string, action: 'accept' | 'decline'): Promise<{ success: boolean; message: string }> => {
  try {
    const { error } = await supabase
      .from('friendships')
      .update({ status: action === 'accept' ? 'accepted' : 'declined' })
      .eq('id', requestId);

    if (error) throw error;

    return { 
      success: true, 
      message: `Friend request ${action}ed successfully` 
    };

  } catch (error) {
    console.error(`Error ${action}ing friend request:`, error);
    return { 
      success: false, 
      message: `Failed to ${action} friend request. Please try again.` 
    };
  }
};

/**
 * Check if two users are friends
 */
export const areFriends = async (userId1: string, userId2: string): Promise<boolean> => {
  const { data, error } = await supabase
    .from('friendships')
    .select('id')
    .eq('status', 'accepted')
    .or(`and(requester_id.eq.${userId1},addressee_id.eq.${userId2}),and(requester_id.eq.${userId2},addressee_id.eq.${userId1})`)
    .single();

  return !error && !!data;
};

/**
 * Get friendship status between two users
 */
export const getFriendshipStatus = async (userId1: string, userId2: string): Promise<'none' | 'pending' | 'accepted' | 'declined'> => {
  const { data, error } = await supabase
    .from('friendships')
    .select('status')
    .or(`and(requester_id.eq.${userId1},addressee_id.eq.${userId2}),and(requester_id.eq.${userId2},addressee_id.eq.${userId1})`)
    .single();

  if (error || !data) return 'none';
  return data.status;
};

/**
 * Remove a friendship (unfriend)
 */
export const removeFriendship = async (userId1: string, userId2: string): Promise<{ success: boolean; message: string }> => {
  try {
    const { error } = await supabase
      .from('friendships')
      .delete()
      .or(`and(requester_id.eq.${userId1},addressee_id.eq.${userId2}),and(requester_id.eq.${userId2},addressee_id.eq.${userId1})`);

    if (error) throw error;

    return { success: true, message: 'Friendship removed successfully' };
  } catch (error) {
    console.error('Error removing friendship:', error);
    return { success: false, message: 'Failed to remove friendship. Please try again.' };
  }
};