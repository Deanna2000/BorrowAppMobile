// app/(tabs)/friends.tsx - Enhanced with invitation system and debugging - NULL SAFETY FIXED
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/contexts/AuthContext';
import { supabase } from '../../src/lib/supabase';

interface Friend {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
}

interface FriendRequest {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
  requester: Friend;
  addressee: Friend;
}

interface Invitation {
  id: string;
  inviter_id: string;
  email: string;
  status: 'pending' | 'accepted' | 'expired';
  created_at: string;
  invited_name?: string;
}

export default function FriendsScreen() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'friends' | 'requests' | 'add'>('friends');
  const [friends, setFriends] = useState<Friend[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequest[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequest[]>([]);
  const [sentInvitations, setSentInvitations] = useState<Invitation[]>([]);
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadFriendsData();
  }, []);

  
  const loadFriendsData = async () => {
    if (!user) return;
    
    setLoading(true);
    try {
      await Promise.all([
        loadFriends(),
        loadIncomingRequests(),
        loadOutgoingRequests(),
        loadSentInvitations()
      ]);
    } catch (error) {
      console.error('Error loading friends data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadFriends = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('friendships')
      .select(`
        id,
        requester:users!friendships_requester_id_fkey(id, first_name, last_name, email),
        addressee:users!friendships_addressee_id_fkey(id, first_name, last_name, email)
      `)
      .eq('status', 'accepted')
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    if (error) {
      console.error('Error loading friends:', error);
      return;
    }

    const friendsList = data?.map(friendship => {
      return friendship.requester.id === user.id 
        ? friendship.addressee 
        : friendship.requester;
    }) || [];

    setFriends(friendsList);
  };

  const loadIncomingRequests = async () => {
    if (!user) return;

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
      .eq('addressee_id', user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading incoming requests:', error);
      return;
    }

    setIncomingRequests(data || []);
  };

  const loadOutgoingRequests = async () => {
    if (!user) return;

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
      .eq('requester_id', user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading outgoing requests:', error);
      return;
    }

    setOutgoingRequests(data || []);
  };

  const loadSentInvitations = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('invitations')
      .select('*')
      .eq('inviter_id', user.id)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error loading sent invitations:', error);
      return;
    }

    setSentInvitations(data || []);
  };

  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // Debug test functions
  const testInvitationFlow = () => {
    console.log('🧪 Starting invitation flow test...');
    
    Alert.alert(
      'Test: Direct Invitation Prompt',
      'This should work if Alert is functioning correctly',
      [
        {
          text: 'Cancel',
          onPress: () => console.log('✅ Test 1 passed: Cancel button works')
        },
        {
          text: 'Continue',
          onPress: () => {
            console.log('✅ Test 1 passed: Continue button works');
            
            Alert.alert(
              'Test: Nested Alert',
              'This tests if nested alerts work (like our invitation options)',
              [
                {
                  text: 'Cancel',
                  onPress: () => console.log('✅ Test 2 passed: Nested alert works')
                },
                {
                  text: 'Success!',
                  onPress: () => {
                    console.log('✅ All tests passed!');
                    Alert.alert('Success', 'Invitation flow should be working now!');
                  }
                }
              ]
            );
          }
        }
      ]
    );
  };

  const testUserSearch = async () => {
    if (!user) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    console.log('🔍 Testing user search...');
    
    try {
      const testEmail = 'definitely-not-real-email@nonexistent-domain-12345.com';
      
      const { data: result, error } = await supabase
        .from('users')
        .select('id, first_name, last_name, email')
        .eq('email', testEmail);
      
      console.log('🔍 Test search result:', result);
      console.log('🔍 Test search error:', error);
      console.log('🔍 Result length:', result?.length || 0);
      
      if (!result || result.length === 0) {
        console.log('✅ User search working correctly - should trigger invitation');
        Alert.alert('Test Result', 'User search is working! Should show invitation prompt for non-existent emails.');
      } else {
        console.log('❌ Unexpected: Found user for test email');
        Alert.alert('Test Result', 'Unexpected result - check console');
      }
      
    } catch (error) {
      console.error('❌ Test search error:', error);
      Alert.alert('Test Error', `Search test failed: ${error.message}`);
    }
  };

  const sendFriendRequestOrInvitation = async () => {
    if (!user) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    if (!emailInput.trim()) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    const email = emailInput.trim().toLowerCase();
    
    if (!validateEmail(email)) {
      Alert.alert('Error', 'Please enter a valid email format');
      return;
    }
    
    if (email === user.email?.toLowerCase()) {
      Alert.alert('Error', 'You cannot send a friend request to yourself');
      return;
    }

    setLoading(true);
    console.log('🔍 DEBUG: Starting friend request/invitation flow');
    console.log('🔍 DEBUG: Search email:', email);
    console.log('🔍 DEBUG: Current user:', user.email, user.id);
    
    try {
      // First, let's see what's in the users table (sample)
      console.log('📊 DEBUG: Checking users table...');
      const { data: allUsers, error: allError } = await supabase
        .from('users')
        .select('email')
        .limit(5);
      
      console.log('📊 DEBUG: Sample users in table:', allUsers);
      console.log('📊 DEBUG: Query error:', allError);

      // Now search for the specific user - using exact match
      console.log('🔍 DEBUG: Searching for specific user...');
      const { data: targetUsers, error: userError } = await supabase
        .from('users')
        .select('id, first_name, last_name, email')
        .eq('email', email); // Changed from .ilike to .eq for exact match

      console.log('🔍 DEBUG: Target user search result:', targetUsers);
      console.log('🔍 DEBUG: Target user search error:', userError);
      console.log('🔍 DEBUG: Number of users found:', targetUsers?.length || 0);

      if (userError) {
        console.error('❌ DEBUG: User search error:', userError);
        Alert.alert('Debug Error', `Database error: ${userError.message}\n\nCheck console for details.`);
        return;
      }

      // Check if user exists
      if (!targetUsers || targetUsers.length === 0) {
        console.log('👻 DEBUG: No user found - should show invitation prompt');
        console.log('👻 DEBUG: About to call showInvitationPrompt with:', email);
        
        // User not found - offer to send invitation
        showInvitationPrompt(email);
        return;
      }

      console.log('✅ DEBUG: User found - proceeding with friend request');
      // User exists - proceed with friend request
      const targetUser = targetUsers[0];
      await handleExistingUserFriendRequest(targetUser);
      
    } catch (error) {
      console.error('❌ DEBUG: Unexpected error:', error);
      Alert.alert('Debug Error', `Failed to process request: ${error.message || 'Unknown error'}\n\nCheck console for details.`);
    } finally {
      setLoading(false);
    }
  };

  const showInvitationPrompt = (email: string) => {
    console.log('💌 DEBUG: showInvitationPrompt called with:', email);
    
    Alert.alert(
      'User Not Found',
      `No account found for ${email}.\n\nWould you like to invite them to join BorrowApp so you can connect?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => console.log('💌 DEBUG: User cancelled invitation')
        },
        {
          text: 'Send Invitation',
          onPress: () => {
            console.log('💌 DEBUG: User chose to send invitation');
            showInvitationOptions(email);
          }
        }
      ]
    );
  };

  const showInvitationOptions = (email: string) => {
    console.log('📤 DEBUG: showInvitationOptions called with:', email);
    
    Alert.alert(
      'How would you like to invite them?',
      'Choose how to send the invitation',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => console.log('📤 DEBUG: User cancelled invitation options')
        },
        {
          text: 'Email',
          onPress: () => {
            console.log('📤 DEBUG: User chose email invitation');
            sendEmailInvitation(email);
          }
        },
        {
          text: 'Share Link',
          onPress: () => {
            console.log('📤 DEBUG: User chose share link invitation');
            shareInvitationLink(email);
          }
        }
      ]
    );
  };

  const handleExistingUserFriendRequest = async (targetUser: Friend) => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Check if friendship already exists
    const { data: existingFriendship, error: friendshipError } = await supabase
      .from('friendships')
      .select('id, status')
      .or(`and(requester_id.eq.${user.id},addressee_id.eq.${targetUser.id}),and(requester_id.eq.${targetUser.id},addressee_id.eq.${user.id})`);

    if (friendshipError) {
      throw new Error('Failed to check existing friendship status');
    }

    if (existingFriendship && existingFriendship.length > 0) {
      const friendship = existingFriendship[0];
      if (friendship.status === 'accepted') {
        Alert.alert('Already Friends', `You are already friends with ${targetUser.first_name} ${targetUser.last_name}`);
        return;
      } else if (friendship.status === 'pending') {
        Alert.alert('Request Pending', `A friend request is already pending with ${targetUser.first_name} ${targetUser.last_name}`);
        return;
      } else {
        // Update declined to pending
        await updateFriendshipRequest(existingFriendship[0].id, targetUser);
        return;
      }
    }

    // Create new friend request
    await createFriendshipRequest(targetUser);
  };

  const createFriendshipRequest = async (targetUser: Friend) => {
    if (!user) {
      throw new Error('User not authenticated');
    }

    const { error: insertError } = await supabase
      .from('friendships')
      .insert({
        requester_id: user.id,
        addressee_id: targetUser.id,
        status: 'pending'
      });

    if (insertError) {
      throw new Error(`Failed to create friendship request: ${insertError.message}`);
    }

    Alert.alert('Success!', `Friend request sent to ${targetUser.first_name} ${targetUser.last_name}`);
    setEmailInput('');
    setNameInput('');
    await loadOutgoingRequests();
  };

  const updateFriendshipRequest = async (friendshipId: string, targetUser: Friend) => {
    const { error: updateError } = await supabase
      .from('friendships')
      .update({ status: 'pending' })
      .eq('id', friendshipId);

    if (updateError) {
      throw new Error(`Failed to update friendship request: ${updateError.message}`);
    }

    Alert.alert('Success!', `Friend request sent to ${targetUser.first_name} ${targetUser.last_name}`);
    setEmailInput('');
    setNameInput('');
    await loadOutgoingRequests();
  };

  const sendEmailInvitation = async (email: string) => {
    if (!user) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    try {
      console.log('📧 DEBUG: Starting email invitation process...');
      
      // First, save the invitation to database
      const { error: insertError } = await supabase
        .from('invitations')
        .insert({
          inviter_id: user.id,
          email: email,
          invited_name: nameInput.trim() || null,
          status: 'pending'
        });

      if (insertError) {
        console.error('📧 DEBUG: Database insert error:', insertError);
        throw insertError;
      }

      console.log('📧 DEBUG: Invitation saved to database');

      // Create email content
      const inviterName = `${user.user_metadata?.first_name || user.email} ${user.user_metadata?.last_name || ''}`.trim();
      const inviteeName = nameInput.trim() || 'there';
      
      const subject = encodeURIComponent(`${inviterName} wants to connect on BorrowApp`);
      const body = encodeURIComponent(
        `Hi ${inviteeName}!\n\n${inviterName} has invited you to join BorrowApp, a simple app for tracking items you lend and borrow with friends.\n\nDownload the app and create your account with this email (${email}) to automatically connect with ${inviterName}.\n\n[App Store Link - Coming Soon]\n[Google Play Link - Coming Soon]\n\nOnce you've created your account, ${inviterName} will be notified and you can start lending and borrowing items together!\n\nBest regards,\nThe BorrowApp Team`
      );

      const emailUrl = `mailto:${email}?subject=${subject}&body=${body}`;
      
      const canOpen = await Linking.canOpenURL(emailUrl);
      if (canOpen) {
        await Linking.openURL(emailUrl);
        Alert.alert('Email Opened', 'Your email app has opened with the invitation. Send it when ready!');
        setEmailInput('');
        setNameInput('');
        await loadSentInvitations();
      } else {
        console.log('📧 DEBUG: Cannot open email, falling back to share');
        // Fallback to share
        await shareInvitationLink(email);
      }
      
    } catch (error) {
      console.error('📧 DEBUG: Error sending email invitation:', error);
      Alert.alert('Error', 'Failed to send invitation. Please try again.');
    }
  };

  const shareInvitationLink = async (email: string) => {
    if (!user) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    try {
      console.log('📱 DEBUG: Starting share invitation process...');
      
      // Save invitation to database
      const { error: insertError } = await supabase
        .from('invitations')
        .insert({
          inviter_id: user.id,
          email: email,
          invited_name: nameInput.trim() || null,
          status: 'pending'
        });

      if (insertError) {
        console.error('📱 DEBUG: Database insert error:', insertError);
        throw insertError;
      }

      console.log('📱 DEBUG: Invitation saved to database');

      const inviterName = `${user.user_metadata?.first_name || user.email} ${user.user_metadata?.last_name || ''}`.trim();
      const inviteeName = nameInput.trim() || 'Friend';
      
      const shareContent = {
        title: 'Join me on BorrowApp!',
        message: `Hi ${inviteeName}!\n\n${inviterName} has invited you to join BorrowApp - a simple app for tracking items you lend and borrow with friends.\n\nDownload the app and create your account with ${email} to connect automatically!\n\n[App Store/Google Play links coming soon]`,
      };

      await Share.share(shareContent);
      
      Alert.alert('Invitation Sent!', `Your invitation to ${inviteeName} has been prepared. They'll be able to connect with you once they create an account.`);
      setEmailInput('');
      setNameInput('');
      await loadSentInvitations();
      
    } catch (error) {
      console.error('📱 DEBUG: Error sharing invitation:', error);
      if (error.message !== 'User did not share') {
        Alert.alert('Error', 'Failed to prepare invitation. Please try again.');
      }
    }
  };

  const respondToFriendRequest = async (requestId: string, action: 'accept' | 'decline') => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('friendships')
        .update({ status: action === 'accept' ? 'accepted' : 'declined' })
        .eq('id', requestId);

      if (error) throw error;

      Alert.alert('Success', `Friend request ${action}ed`);
      await loadFriendsData();
      
    } catch (error) {
      console.error(`Error ${action}ing friend request:`, error);
      Alert.alert('Error', `Failed to ${action} friend request. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFriendsData();
    setRefreshing(false);
  };

  // Add test invitations table function
  const testInvitationsTable = async () => {
    if (!user) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    console.log('🧪 Testing invitations table...');
    
    try {
      // Test 1: Simple select to check if table exists
      const { data: tableTest, error: tableError } = await supabase
        .from('invitations')
        .select('id')
        .limit(1);
      
      console.log('🧪 Table access test:', tableTest);
      console.log('🧪 Table error:', tableError);

      if (tableError) {
        Alert.alert('Table Test Failed', `Cannot access invitations table: ${tableError.message}\n\nThe table may not exist or have incorrect schema. Please run the SQL script to create it.`);
        return;
      }

      // Test 2: Try to get existing invitations
      const { data: existingInvitations, error: selectError } = await supabase
        .from('invitations')
        .select('*')
        .eq('inviter_id', user.id)
        .limit(3);
      
      console.log('🧪 Existing invitations:', existingInvitations);
      console.log('🧪 Select error:', selectError);

      // Test 3: Check table structure by trying to select specific columns
      const { data: structureTest, error: structureError } = await supabase
        .from('invitations')
        .select('id, inviter_id, email, invited_name, status, created_at')
        .limit(1);
      
      console.log('🧪 Structure test:', structureTest);
      console.log('🧪 Structure error:', structureError);

      const tableExists = !tableError;
      const hasCorrectColumns = !structureError;
      
      Alert.alert('Table Test Results', 
        `Table exists: ${tableExists ? 'YES' : 'NO'}\n` +
        `Correct schema: ${hasCorrectColumns ? 'YES' : 'NO'}\n` +
        `Your invitations: ${existingInvitations?.length || 0}\n\n` +
        `${!tableExists || !hasCorrectColumns ? 'Please run the SQL script to create/fix the table.' : 'Table is working correctly!'}`
      );
      
    } catch (error) {
      console.error('🧪 Test error:', error);
      Alert.alert('Test Error', `${error.message}\n\nThe invitations table likely doesn't exist. Please run the SQL script first.`);
    }
  };

  const TabButton = ({ title, tab }: { title: string; tab: typeof activeTab }) => (
    <TouchableOpacity
      style={[styles.tabButton, activeTab === tab && styles.activeTabButton]}
      onPress={() => setActiveTab(tab)}
    >
      <Text style={[styles.tabButtonText, activeTab === tab && styles.activeTabButtonText]}>
        {title}
      </Text>
    </TouchableOpacity>
  );

  const FriendCard = ({ friend }: { friend: Friend }) => (
    <View style={styles.card}>
      <View style={styles.cardContent}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {friend.first_name?.charAt(0) || 'U'}{friend.last_name?.charAt(0) || 'U'}
          </Text>
        </View>
        <View style={styles.friendInfo}>
          <Text style={styles.friendName}>
            {friend.first_name} {friend.last_name}
          </Text>
          <Text style={styles.friendEmail}>{friend.email}</Text>
        </View>
      </View>
    </View>
  );

  const RequestCard = ({ request, type }: { request: FriendRequest; type: 'incoming' | 'outgoing' }) => {
    const friend = type === 'incoming' ? request.requester : request.addressee;
    
    return (
      <View style={styles.card}>
        <View style={styles.cardContent}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {friend?.first_name?.charAt(0) || 'U'}{friend?.last_name?.charAt(0) || 'U'}
            </Text>
          </View>
          <View style={styles.friendInfo}>
            <Text style={styles.friendName}>
              {friend?.first_name} {friend?.last_name}
            </Text>
            <Text style={styles.friendEmail}>{friend?.email}</Text>
            <Text style={styles.requestDate}>
              {new Date(request.created_at).toLocaleDateString()}
            </Text>
          </View>
          {type === 'incoming' && (
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={[styles.actionButton, styles.acceptButton]}
                onPress={() => respondToFriendRequest(request.id, 'accept')}
                disabled={loading}
              >
                <Text style={styles.acceptButtonText}>Accept</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, styles.declineButton]}
                onPress={() => respondToFriendRequest(request.id, 'decline')}
                disabled={loading}
              >
                <Text style={styles.declineButtonText}>Decline</Text>
              </TouchableOpacity>
            </View>
          )}
          {type === 'outgoing' && (
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingText}>Pending</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  const InvitationCard = ({ invitation }: { invitation: Invitation }) => (
    <View style={styles.card}>
      <View style={styles.cardContent}>
        <View style={[styles.avatar, styles.invitationAvatar]}>
          <Text style={styles.avatarText}>
            {invitation.invited_name?.charAt(0) || invitation.email.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.friendInfo}>
          <Text style={styles.friendName}>
            {invitation.invited_name || 'Friend'}
          </Text>
          <Text style={styles.friendEmail}>{invitation.email}</Text>
          <Text style={styles.requestDate}>
            Invited {new Date(invitation.created_at).toLocaleDateString()}
          </Text>
        </View>
        <View style={styles.invitationBadge}>
          <Text style={styles.invitationText}>Invited</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Friends</Text>
        <View style={styles.debugButtons}>
          <TouchableOpacity 
            style={styles.debugButton}
            onPress={testInvitationFlow}
          >
            <Text style={styles.debugButtonText}>Test Flow</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.debugButton}
            onPress={testUserSearch}
          >
            <Text style={styles.debugButtonText}>Test Search</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.debugButton}
            onPress={testInvitationsTable}
          >
            <Text style={styles.debugButtonText}>Test Table</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabContainer}>
        <TabButton title="Friends" tab="friends" />
        <TabButton title="Requests" tab="requests" />
        <TabButton title="Add Friend" tab="add" />
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {activeTab === 'friends' && (
          <View>
            {friends.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateTitle}>No Friends Yet</Text>
                <Text style={styles.emptyStateText}>
                  Add friends to start lending and borrowing items
                </Text>
              </View>
            ) : (
              friends.map((friend) => (
                <FriendCard key={friend.id} friend={friend} />
              ))
            )}
          </View>
        )}

        {activeTab === 'requests' && (
          <View>
            {incomingRequests.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Incoming Requests</Text>
                {incomingRequests.map((request) => (
                  <RequestCard key={request.id} request={request} type="incoming" />
                ))}
              </View>
            )}

            {outgoingRequests.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Sent Requests</Text>
                {outgoingRequests.map((request) => (
                  <RequestCard key={request.id} request={request} type="outgoing" />
                ))}
              </View>
            )}

            {sentInvitations.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Pending Invitations</Text>
                {sentInvitations.map((invitation) => (
                  <InvitationCard key={invitation.id} invitation={invitation} />
                ))}
              </View>
            )}

            {incomingRequests.length === 0 && outgoingRequests.length === 0 && sentInvitations.length === 0 && (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateTitle}>No Requests or Invitations</Text>
                <Text style={styles.emptyStateText}>
                  Friend requests and invitations you send or receive will appear here
                </Text>
              </View>
            )}
          </View>
        )}

        {activeTab === 'add' && (
          <View style={styles.addFriendContainer}>
            <Text style={styles.addFriendTitle}>Add a Friend</Text>
            <Text style={styles.addFriendSubtitle}>
              Enter your friend's email to send a friend request, or invite them to join BorrowApp
            </Text>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Friend's Name (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="What should we call them?"
                value={nameInput}
                onChangeText={setNameInput}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Email Address *</Text>
              <TextInput
                style={styles.input}
                placeholder="friend@example.com"
                value={emailInput}
                onChangeText={setEmailInput}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>
            
            <TouchableOpacity
              style={[styles.sendButton, loading && styles.sendButtonDisabled]}
              onPress={sendFriendRequestOrInvitation}
              disabled={loading || !emailInput.trim()}
            >
              <Text style={styles.sendButtonText}>
                {loading ? 'Processing...' : 'Add Friend'}
              </Text>
            </TouchableOpacity>

            <Text style={styles.helpText}>
              If they don't have an account yet, we'll help you invite them to join BorrowApp!
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#212529',
  },
  debugButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  debugButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#6c757d',
    borderRadius: 4,
  },
  debugButtonText: {
    color: 'white',
    fontSize: 12,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginRight: 8,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    alignItems: 'center',
  },
  activeTabButton: {
    backgroundColor: '#007bff',
  },
  tabButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6c757d',
  },
  activeTabButtonText: {
    color: 'white',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  card: {
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#007bff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  invitationAvatar: {
    backgroundColor: '#6f42c1',
  },
  avatarText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  friendInfo: {
    flex: 1,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 4,
  },
  friendEmail: {
    fontSize: 14,
    color: '#6c757d',
  },
  requestDate: {
    fontSize: 12,
    color: '#adb5bd',
    marginTop: 2,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 70,
    alignItems: 'center',
  },
  acceptButton: {
    backgroundColor: '#28a745',
  },
  acceptButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  declineButton: {
    backgroundColor: '#dc3545',
  },
  declineButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  pendingBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#ffc107',
    borderRadius: 12,
  },
  pendingText: {
    color: '#212529',
    fontSize: 12,
    fontWeight: '600',
  },
  invitationBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#6f42c1',
    borderRadius: 12,
  },
  invitationText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6c757d',
    textAlign: 'center',
    maxWidth: 280,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 16,
  },
  addFriendContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  addFriendTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: 8,
    textAlign: 'center',
  },
  addFriendSubtitle: {
    fontSize: 14,
    color: '#6c757d',
    textAlign: 'center',
    marginBottom: 24,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#495057',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#dee2e6',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: '#f8f9fa',
  },
  sendButton: {
    backgroundColor: '#007bff',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  sendButtonDisabled: {
    backgroundColor: '#adb5bd',
  },
  sendButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  helpText: {
    fontSize: 12,
    color: '#6c757d',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});