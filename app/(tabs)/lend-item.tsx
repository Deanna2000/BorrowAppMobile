// app/(tabs)/lend-item.tsx - Updated with referral link system
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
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
import { Friend, getFriends } from '../../src/utils/friendsUtils';

const CATEGORIES = [
  'Electronics',
  'Books',
  'Tools',
  'Sports & Recreation',
  'Household Items',
  'Clothing',
  'Games',
  'Other'
];

const VALUE_TIERS = [
  { key: 'everyday', label: 'Everyday', description: 'Items you use regularly and can easily replace' },
  { key: 'essential', label: 'Essential', description: 'Important items that would be inconvenient to lose' },
  { key: 'heirloom', label: 'Heirloom', description: 'Precious or irreplaceable items with special meaning' }
];

export default function LendItemScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(true);

  // Form state
  const [itemName, setItemName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [valueTier, setValueTier] = useState('');
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);
  const [dueDate, setDueDate] = useState('');

  // Modal and invite state
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState('');

  useEffect(() => {
    loadFriends();
  }, []);

  const loadFriends = async () => {
    if (!user) return;
    
    try {
      const friendsList = await getFriends(user.id);
      setFriends(friendsList);
    } catch (error) {
      console.error('Error loading friends:', error);
      Alert.alert('Error', 'Failed to load friends list');
    } finally {
      setLoadingFriends(false);
    }
  };

  const sendInvitationAndCreateTransaction = async () => {
    if (!user) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    setLoading(true);
    try {
      // Create invitation with referral code (database will auto-generate the code)
      const { data: invitation, error: inviteError } = await supabase
        .from('invitations')
        .insert({
          inviter_id: user.id,
          invited_name: inviteName.trim() || null,
          status: 'pending'
        })
        .select('referral_code')
        .single();

      if (inviteError) {
        console.error('Invitation error:', inviteError);
        Alert.alert('Error', 'Failed to create invitation. Please make sure the invitations table is set up properly.');
        return;
      }

      const referralCode = invitation.referral_code;
      
      // Close modal
      setShowInviteModal(false);

      // Create shareable content with referral code (no link needed)
      const inviterName = `${user.user_metadata?.first_name || user.email} ${user.user_metadata?.last_name || ''}`.trim();
      const inviteeName = inviteName.trim() || 'Friend';
      
      const shareContent = {
        title: 'Join me on BorrowApp!',
        message: `Hi ${inviteeName}!\n\n${inviterName} has invited you to join BorrowApp - a simple app for tracking items you lend and borrow with friends.\n\nWhen you download the app and sign up, use this referral code to automatically connect with me:\n\n🔗 ${referralCode}\n\nJust enter this code during signup and we'll be connected as friends!\n\nSee you on BorrowApp!`,
      };

      try {
        await Share.share(shareContent);
        Alert.alert(
          'Invitation Created!',
          `Your invitation link has been created. When ${inviteeName} uses your link to join BorrowApp, you'll automatically be connected as friends!`,
          [
            {
              text: 'Done',
              onPress: () => resetForm()
            }
          ]
        );
    } catch (error: any) {
    if (error.message !== 'User did not share') {
        console.error('Error sharing:', error);
        Alert.alert('Error', 'Failed to share invitation');
    } else {
        // User cancelled sharing, but invitation is still created
        const referralLink = `Download BorrowApp and use code ${referralCode} to connect with me!`;
        
        Alert.alert(
        'Invitation Created',
        `Your invitation link is ready. You can share it anytime: ${referralLink}`,
        [
            {
            text: 'Done',
            onPress: () => resetForm()
            }
        ]
        );
    }
}
    } catch (error) {
      console.error('Error creating invitation:', error);
      Alert.alert('Error', 'Failed to create invitation. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLendItem = async () => {
    if (!user) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    if (!itemName.trim() || !category || !valueTier) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    if (!selectedFriend) {
      Alert.alert('Error', 'Please select a friend to lend to');
      return;
    }

    setLoading(true);
    try {
      // Create the item first with correct value_tier format
      const { data: item, error: itemError } = await supabase
        .from('items')
        .insert({
          owner_id: user.id,
          name: itemName.trim(),
          description: description.trim(),
          category,
          value_tier: valueTier
        })
        .select()
        .single();

      if (itemError) {
        console.error('Item creation error:', itemError);
        throw itemError;
      }

      // Create the lending transaction
      const dueDateTime = dueDate ? new Date(dueDate).toISOString() : null;
      const { error: transactionError } = await supabase
        .from('lending_transactions')
        .insert({
          item_id: item.id,
          lender_id: user.id,
          borrower_id: selectedFriend.id,
          status: 'active',
          due_date: dueDateTime
        });

      if (transactionError) throw transactionError;

      Alert.alert(
        'Success',
        `"${itemName}" has been lent to ${selectedFriend.first_name} ${selectedFriend.last_name}`,
        [
          {
            text: 'OK',
            onPress: () => {
              resetForm();
              // Navigate to collection to see the new transaction
              router.push('/(tabs)/collection');
            }
          }
        ]
      );

    } catch (error) {
      console.error('Error creating lending transaction:', error);
      Alert.alert('Error', `Failed to create lending transaction: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setItemName('');
    setDescription('');
    setCategory('');
    setValueTier('');
    setSelectedFriend(null);
    setDueDate('');
    setShowInviteModal(false);
    setInviteName('');
  };

  const openInviteModal = () => {
    setInviteName('');
    setShowInviteModal(true);
  };

  const closeInviteModal = () => {
    setShowInviteModal(false);
  };

  const FriendSelector = () => {
    if (loadingFriends) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#007bff" />
          <Text style={styles.loadingText}>Loading friends...</Text>
        </View>
      );
    }

    return (
      <View style={styles.friendsSection}>
        <Text style={styles.sectionTitle}>Who are you lending to? *</Text>
        
        {friends.length === 0 ? (
          <View style={styles.noFriendsContainer}>
            <Text style={styles.noFriendsTitle}>No Friends Added Yet</Text>
            <Text style={styles.noFriendsText}>
              You need to add friends before you can lend items to them.
            </Text>
            <TouchableOpacity
              style={styles.addFriendsButton}
              onPress={() => router.push('/(tabs)/friends')}
            >
              <Text style={styles.addFriendsButtonText}>Add Friends</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.friendSelectionContainer}>
            <TouchableOpacity
              style={styles.dropdownButton}
              onPress={() => {
                Alert.alert(
                  'Select a Friend',
                  'Choose who you want to lend this item to:',
                  [
                    ...friends.map(friend => ({
                      text: `${friend.first_name} ${friend.last_name}`,
                      onPress: () => setSelectedFriend(friend)
                    })),
                    {
                      text: 'Cancel',
                      style: 'cancel'
                    }
                  ]
                );
              }}
            >
              <Text style={[
                styles.dropdownButtonText,
                !selectedFriend && styles.dropdownPlaceholder
              ]}>
                {selectedFriend 
                  ? `${selectedFriend.first_name} ${selectedFriend.last_name}`
                  : 'Select a friend...'
                }
              </Text>
              <Text style={styles.dropdownArrow}>▼</Text>
            </TouchableOpacity>
            
            {selectedFriend && (
              <View style={styles.selectedFriendInfo}>
                <View style={styles.selectedFriendAvatar}>
                  <Text style={styles.selectedFriendAvatarText}>
                    {selectedFriend.first_name.charAt(0)}{selectedFriend.last_name.charAt(0)}
                  </Text>
                </View>
                <View style={styles.selectedFriendDetails}>
                  <Text style={styles.selectedFriendName}>
                    {selectedFriend.first_name} {selectedFriend.last_name}
                  </Text>
                  <Text style={styles.selectedFriendEmail}>
                    {selectedFriend.email}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.clearSelectionButton}
                  onPress={() => setSelectedFriend(null)}
                >
                  <Text style={styles.clearSelectionText}>✕</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* Invite New Friend Button */}
        <TouchableOpacity
          style={styles.inviteButton}
          onPress={openInviteModal}
        >
          <Text style={styles.inviteButtonText}>+ Invite New Friend</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const canSubmit = () => {
    return itemName.trim() && category && valueTier && selectedFriend;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Lend an Item</Text>
        <Text style={styles.subtitle}>Create a new lending transaction</Text>
      </View>

      <ScrollView 
        style={styles.content} 
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
      >
        {/* Item Name */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Item Name *</Text>
          <TextInput
            style={styles.textInput}
            placeholder="What are you lending?"
            value={itemName}
            onChangeText={setItemName}
          />
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          <TextInput
            style={[styles.textInput, styles.textArea]}
            placeholder="Add details about the item (optional)"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Category */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Category *</Text>
          <View style={styles.optionsGrid}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.optionButton,
                  category === cat && styles.selectedOption
                ]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[
                  styles.optionText,
                  category === cat && styles.selectedOptionText
                ]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Value Tier */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Item Importance *</Text>
          <Text style={styles.sectionSubtitle}>How would you categorize this item?</Text>
          <View style={styles.optionsColumn}>
            {VALUE_TIERS.map((tier) => (
              <TouchableOpacity
                key={tier.key}
                style={[
                  styles.valueOption,
                  valueTier === tier.key && styles.selectedValueOption
                ]}
                onPress={() => setValueTier(tier.key)}
              >
                <Text style={[
                  styles.valueOptionTitle,
                  valueTier === tier.key && styles.selectedValueOptionTitle
                ]}>
                  {tier.label}
                </Text>
                <Text style={[
                  styles.valueOptionDescription,
                  valueTier === tier.key && styles.selectedValueOptionDescription
                ]}>
                  {tier.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Friend Selector */}
        <View style={styles.section}>
          <FriendSelector />
        </View>

        {/* Due Date */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Due Date (Optional)</Text>
          <TextInput
            style={styles.textInput}
            placeholder="YYYY-MM-DD"
            value={dueDate}
            onChangeText={setDueDate}
          />
          <Text style={styles.helperText}>
            When do you need this item back?
          </Text>
        </View>

        {/* Submit Button */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            (!canSubmit() || loading) && styles.submitButtonDisabled
          ]}
          onPress={handleLendItem}
          disabled={!canSubmit() || loading}
        >
          <Text style={styles.submitButtonText}>
            {loading ? 'Processing...' : 'Lend Item'}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Invite Modal */}
      <Modal
        visible={showInviteModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeInviteModal}
      >
        <SafeAreaView style={styles.modalContainer}>
          <KeyboardAvoidingView 
            style={styles.modalContent}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={closeInviteModal}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Invite a Friend</Text>
              <TouchableOpacity 
                onPress={sendInvitationAndCreateTransaction}
                disabled={loading}
              >
                <Text style={[
                  styles.modalSendText,
                  loading && styles.modalSendTextDisabled
                ]}>
                  {loading ? 'Creating...' : 'Create Link'}
                </Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScrollView} keyboardShouldPersistTaps="handled">
              <View style={styles.modalForm}>
                <Text style={styles.modalDescription}>
                  Create a special invitation link that will automatically connect you with your friend when they join BorrowApp
                </Text>

                <View style={styles.modalInputGroup}>
                  <Text style={styles.modalInputLabel}>Friend's Name (Optional)</Text>
                  <TextInput
                    style={styles.modalTextInput}
                    placeholder="What should we call them?"
                    value={inviteName}
                    onChangeText={setInviteName}
                    autoCapitalize="words"
                    returnKeyType="done"
                    autoCorrect={false}
                  />
                </View>

                <View style={styles.modalInfoBox}>
                  <Text style={styles.modalInfoTitle}>How it works:</Text>
                  <Text style={styles.modalInfoText}>
                    1. We'll create a unique invitation link{'\n'}
                    2. You can share it via text, social media, or any app{'\n'}
                    3. When they use your link to join BorrowApp, you'll automatically become friends{'\n'}
                    4. No email required!
                  </Text>
                </View>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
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
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6c757d',
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 12,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#dee2e6',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionsColumn: {
    gap: 8,
  },
  optionButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#dee2e6',
    backgroundColor: 'white',
  },
  selectedOption: {
    backgroundColor: '#007bff',
    borderColor: '#007bff',
  },
  optionText: {
    fontSize: 14,
    color: '#495057',
  },
  selectedOptionText: {
    color: 'white',
  },
  valueOption: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#dee2e6',
    backgroundColor: 'white',
    marginBottom: 8,
  },
  selectedValueOption: {
    backgroundColor: '#007bff',
    borderColor: '#007bff',
  },
  valueOptionTitle: {
    fontSize: 16,
    color: '#495057',
    fontWeight: '600',
    marginBottom: 4,
  },
  selectedValueOptionTitle: {
    color: 'white',
  },
  valueOptionDescription: {
    fontSize: 13,
    color: '#6c757d',
    lineHeight: 18,
  },
  selectedValueOptionDescription: {
    color: 'rgba(255, 255, 255, 0.9)',
  },
  friendsSection: {
    marginBottom: 8,
  },
  friendSelectionContainer: {
    marginBottom: 16,
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dee2e6',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    minHeight: 48,
  },
  dropdownButtonText: {
    fontSize: 16,
    color: '#495057',
    flex: 1,
  },
  dropdownPlaceholder: {
    color: '#adb5bd',
  },
  dropdownArrow: {
    fontSize: 12,
    color: '#6c757d',
    marginLeft: 8,
  },
  selectedFriendInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  selectedFriendAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#007bff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  selectedFriendAvatarText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  selectedFriendDetails: {
    flex: 1,
  },
  selectedFriendName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 2,
  },
  selectedFriendEmail: {
    fontSize: 14,
    color: '#6c757d',
  },
  clearSelectionButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#dc3545',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  clearSelectionText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  inviteButton: {
    borderWidth: 1,
    borderColor: '#007bff',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    marginTop: 12,
    backgroundColor: 'white',
  },
  inviteButtonText: {
    color: '#007bff',
    fontSize: 14,
    fontWeight: '600',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    marginLeft: 8,
    color: '#6c757d',
  },
  noFriendsContainer: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: 'white',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  noFriendsTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 8,
  },
  noFriendsText: {
    fontSize: 14,
    color: '#6c757d',
    textAlign: 'center',
    marginBottom: 16,
    maxWidth: 280,
  },
  addFriendsButton: {
    backgroundColor: '#007bff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addFriendsButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  helperText: {
    fontSize: 12,
    color: '#6c757d',
    marginTop: 4,
  },
  submitButton: {
    backgroundColor: '#007bff',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 40,
  },
  submitButtonDisabled: {
    backgroundColor: '#adb5bd',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  modalContent: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
  },
  modalCancelText: {
    fontSize: 16,
    color: '#007bff',
  },
  modalSendText: {
    fontSize: 16,
    color: '#007bff',
    fontWeight: '600',
  },
  modalSendTextDisabled: {
    color: '#adb5bd',
  },
  modalScrollView: {
    flex: 1,
  },
  modalForm: {
    padding: 20,
  },
  modalDescription: {
    fontSize: 16,
    color: '#495057',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  modalInputGroup: {
    marginBottom: 20,
  },
  modalInputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 8,
  },
  modalTextInput: {
    borderWidth: 1,
    borderColor: '#dee2e6',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    backgroundColor: 'white',
  },
  modalHelperText: {
    fontSize: 14,
    color: '#6c757d',
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 16,
  },
  modalInfoBox: {
    backgroundColor: '#e3f2fd',
    borderRadius: 8,
    padding: 16,
    marginTop: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#007bff',
  },
  modalInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 8,
  },
  modalInfoText: {
    fontSize: 14,
    color: '#495057',
    lineHeight: 20,
  },
});