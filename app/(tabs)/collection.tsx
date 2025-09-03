import { Collapsible } from '@/components/Collapsible';
import ParallaxScrollView from '@/components/ParallaxScrollView';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { FlatList, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../src/contexts/AuthContext';
import { supabase } from '../../src/lib/supabase';

interface LendingTransaction {
  id: string;
  item: {
    name: string;
    description: string;
    category: string;
    value_tier: string;
  };
  borrower: {
    first_name: string;
    last_name: string;
    email: string;
  };
  lender: {
    first_name: string;
    last_name: string;
    email: string;
  };
  status: string;
  due_date: string;
  lent_date: string;
  created_at: string;
}

export default function CollectionScreen() {
  const [lendingOut, setLendingOut] = useState<LendingTransaction[]>([]);
  const [borrowing, setBorrowing] = useState<LendingTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    if (!user) return;

    try {
      // Get transactions where user is the lender
      const { data: lendingData, error: lendingError } = await supabase
        .from('lending_transactions')
        .select(`
          *,
          item:items(*),
          borrower:users!lending_transactions_borrower_id_fkey(first_name, last_name, email)
        `)
        .eq('lender_id', user.id)
        .in('status', ['active', 'requested', 'return_requested'])
        .order('created_at', { ascending: false });

      // Get transactions where user is the borrower
      const { data: borrowingData, error: borrowingError } = await supabase
        .from('lending_transactions')
        .select(`
          *,
          item:items(*),
          lender:users!lending_transactions_lender_id_fkey(first_name, last_name, email)
        `)
        .eq('borrower_id', user.id)
        .in('status', ['active', 'requested', 'return_requested'])
        .order('created_at', { ascending: false });

      if (lendingError || borrowingError) {
        console.error('Error fetching transactions:', lendingError || borrowingError);
      } else {
        setLendingOut(lendingData || []);
        setBorrowing(borrowingData || []);
      }
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLendItem = () => {
    router.push('/(tabs)/lend-item');
  };

  const handleBorrowRequest = () => {
    router.push('/(tabs)/borrow-item');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'requested': return '#FF9500';
      case 'active': return '#34C759';
      case 'return_requested': return '#007AFF';
      default: return '#666';
    }
  };

  const getStatusText = (status: string, isLender: boolean) => {
    switch (status) {
      case 'requested': return isLender ? 'Pending your approval' : 'Awaiting approval';
      case 'active': return 'Currently borrowed';
      case 'return_requested': return isLender ? 'Return requested' : 'Return pending';
      default: return status;
    }
  };

  const renderLendingItem = ({ item }: { item: LendingTransaction }) => (
    <ThemedView style={styles.itemCard}>
      <ThemedText style={styles.itemTitle}>{item.item.name}</ThemedText>
      <ThemedText style={styles.itemDetails}>
        Lent to: {item.borrower.first_name} {item.borrower.last_name}
      </ThemedText>
      {item.due_date && (
        <ThemedText style={styles.itemDetails}>
          Due: {formatDate(item.due_date)}
        </ThemedText>
      )}
      <ThemedText style={[styles.status, { color: getStatusColor(item.status) }]}>
        {getStatusText(item.status, true)}
      </ThemedText>
    </ThemedView>
  );

  const renderBorrowingItem = ({ item }: { item: LendingTransaction }) => (
    <ThemedView style={styles.itemCard}>
      <ThemedText style={styles.itemTitle}>{item.item.name}</ThemedText>
      <ThemedText style={styles.itemDetails}>
        Borrowed from: {item.lender.first_name} {item.lender.last_name}
      </ThemedText>
      {item.due_date && (
        <ThemedText style={styles.itemDetails}>
          Due: {formatDate(item.due_date)}
        </ThemedText>
      )}
      <ThemedText style={[styles.status, { color: getStatusColor(item.status) }]}>
        {getStatusText(item.status, false)}
      </ThemedText>
    </ThemedView>
  );

  return (
    <ParallaxScrollView
      headerBackgroundColor={{ light: '#D4C4FB', dark: '#48319D' }}
      headerImage={
        <IconSymbol
          size={310}
          color="#808080"
          name="archivebox.fill"
          style={styles.headerImage}
        />
      }>
      <ThemedView style={styles.titleContainer}>
        <ThemedText type="title">Lending Tracker</ThemedText>
      </ThemedView>

      <ThemedText style={styles.subtitle}>
        Track items you're lending to friends and borrowing from others.
      </ThemedText>

      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.primaryButton} onPress={handleLendItem}>
          <ThemedText style={styles.buttonText}>Lend an Item</ThemedText>
        </TouchableOpacity>
        <TouchableOpacity style={styles.secondaryButton} onPress={handleBorrowRequest}>
          <ThemedText style={styles.secondaryButtonText}>Request to Borrow</ThemedText>
        </TouchableOpacity>
      </View>

      <Collapsible title={`Items I'm Lending Out (${lendingOut.length})`}>
        {loading ? (
          <ThemedText>Loading your lending activity...</ThemedText>
        ) : lendingOut.length === 0 ? (
          <View style={styles.emptyState}>
            <ThemedText style={styles.emptyText}>
              No active lending transactions
            </ThemedText>
            <ThemedText style={styles.emptySubtext}>
              Lend an item to a friend to get started!
            </ThemedText>
          </View>
        ) : (
          <FlatList
            data={lendingOut}
            renderItem={renderLendingItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
          />
        )}
      </Collapsible>
      
      <Collapsible title={`Items I'm Borrowing (${borrowing.length})`}>
        {loading ? (
          <ThemedText>Loading your borrowing activity...</ThemedText>
        ) : borrowing.length === 0 ? (
          <View style={styles.emptyState}>
            <ThemedText style={styles.emptyText}>
              No active borrowing transactions
            </ThemedText>
            <ThemedText style={styles.emptySubtext}>
              Request to borrow something from a friend!
            </ThemedText>
          </View>
        ) : (
          <FlatList
            data={borrowing}
            renderItem={renderBorrowingItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
          />
        )}
      </Collapsible>
    </ParallaxScrollView>
  );
}

const styles = StyleSheet.create({
  headerImage: {
    color: '#808080',
    bottom: -90,
    left: -35,
    position: 'absolute',
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subtitle: {
    marginBottom: 20,
    opacity: 0.8,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
  },
  secondaryButtonText: {
    color: '#007AFF',
    fontWeight: '600',
    fontSize: 16,
  },
  itemCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    padding: 12,
    marginVertical: 6,
    marginHorizontal: 4,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  itemDetails: {
    fontSize: 14,
    opacity: 0.8,
    marginBottom: 2,
  },
  status: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  emptyText: {
    fontSize: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
  },
});