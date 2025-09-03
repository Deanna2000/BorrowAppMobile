import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useAuth } from '../../src/contexts/AuthContext';
import { supabase } from '../../src/lib/supabase';

const VALUE_TIERS = [
  { id: 'everyday', label: 'Everyday', description: 'Common items, easy to replace' },
  { id: 'essential', label: 'Essential', description: 'Important items, some value' },
  { id: 'heirloom', label: 'Family Heirloom', description: 'Precious, irreplaceable items' },
];

const CATEGORIES = [
  'Electronics',
  'Books',
  'Clothing',
  'Tools',
  'Kitchen',
  'Sports & Outdoors',
  'Games',
  'Other',
];

export default function AddItemScreen() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [valueTier, setValueTier] = useState<'everyday' | 'essential' | 'heirloom'>('everyday');
  const [estimatedValue, setEstimatedValue] = useState('');
  const [isLendable, setIsLendable] = useState(true);
  const [loading, setLoading] = useState(false);
  
  const { user } = useAuth();
  const router = useRouter();

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Item name is required');
      return;
    }

    if (!category) {
      Alert.alert('Error', 'Please select a category');
      return;
    }

    setLoading(true);

    try {
      const itemData = {
        owner_id: user?.id,
        name: name.trim(),
        description: description.trim(),
        category,
        value_tier: valueTier,
        estimated_value: estimatedValue ? parseFloat(estimatedValue) : null,
        is_lendable: isLendable,
      };

      const { error } = await supabase
        .from('items')
        .insert([itemData]);

      if (error) {
        console.error('Error creating item:', error);
        Alert.alert('Error', 'Failed to create item. Please try again.');
      } else {
        Alert.alert('Success', 'Item added to your collection!', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      }
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.cancelButton}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Add New Item</Text>
        <TouchableOpacity onPress={handleSave} disabled={loading}>
          <Text style={[styles.saveButton, loading && styles.saveButtonDisabled]}>
            {loading ? 'Saving...' : 'Save'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.label}>Item Name *</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="What are you adding to your collection?"
            maxLength={100}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Add details about condition, brand, etc."
            multiline
            numberOfLines={3}
            maxLength={500}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Category *</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryContainer}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryChip,
                  category === cat && styles.categoryChipSelected
                ]}
                onPress={() => setCategory(cat)}
              >
                <Text style={[
                  styles.categoryChipText,
                  category === cat && styles.categoryChipTextSelected
                ]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Value Tier</Text>
          <Text style={styles.helper}>This helps friends understand how carefully to handle your item</Text>
          {VALUE_TIERS.map((tier) => (
            <TouchableOpacity
              key={tier.id}
              style={[
                styles.tierOption,
                valueTier === tier.id && styles.tierOptionSelected
              ]}
              onPress={() => setValueTier(tier.id as any)}
            >
              <View style={styles.tierInfo}>
                <Text style={[
                  styles.tierLabel,
                  valueTier === tier.id && styles.tierLabelSelected
                ]}>
                  {tier.label}
                </Text>
                <Text style={styles.tierDescription}>{tier.description}</Text>
              </View>
              <View style={[
                styles.radio,
                valueTier === tier.id && styles.radioSelected
              ]} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Estimated Value (Optional)</Text>
          <TextInput
            style={styles.input}
            value={estimatedValue}
            onChangeText={setEstimatedValue}
            placeholder="0.00"
            keyboardType="decimal-pad"
            maxLength={10}
          />
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={styles.toggleRow}
            onPress={() => setIsLendable(!isLendable)}
          >
            <View style={styles.toggleInfo}>
              <Text style={styles.label}>Available to Lend</Text>
              <Text style={styles.helper}>Friends can request to borrow this item</Text>
            </View>
            <View style={[styles.toggle, isLendable && styles.toggleOn]}>
              <View style={[styles.toggleIndicator, isLendable && styles.toggleIndicatorOn]} />
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  cancelButton: {
    fontSize: 16,
    color: '#007AFF',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
  },
  saveButton: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: '600',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  form: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 25,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    color: '#333',
  },
  helper: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: 'white',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  categoryContainer: {
    marginBottom: 10,
  },
  categoryChip: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginRight: 10,
  },
  categoryChipSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#333',
  },
  categoryChipTextSelected: {
    color: 'white',
  },
  tierOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 16,
    marginBottom: 8,
  },
  tierOptionSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#f0f8ff',
  },
  tierInfo: {
    flex: 1,
  },
  tierLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  tierLabelSelected: {
    color: '#007AFF',
  },
  tierDescription: {
    fontSize: 14,
    color: '#666',
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ddd',
  },
  radioSelected: {
    borderColor: '#007AFF',
    backgroundColor: '#007AFF',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 16,
  },
  toggleInfo: {
    flex: 1,
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#ddd',
    justifyContent: 'center',
    padding: 2,
  },
  toggleOn: {
    backgroundColor: '#007AFF',
  },
  toggleIndicator: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'white',
  },
  toggleIndicatorOn: {
    alignSelf: 'flex-end',
  },
});