import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { supabase } from '../../src/lib/supabase';

export default function ConfirmScreen() {
  const { token_hash, type } = useLocalSearchParams();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('Confirming your account...');

  useEffect(() => {
    const confirmEmail = async () => {
      try {
        if (type === 'signup' && token_hash) {
          // Verify the email using the token
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash: token_hash as string,
            type: 'signup'
          });

          if (error) {
            console.error('Verification error:', error);
            setMessage('Email verification failed. Please try again.');
            return;
          }

          if (data.user) {
            setMessage('Email confirmed! Welcome to BorrowApp!');
            
            // Give user a moment to see the success message
            setTimeout(() => {
              // Navigate to main app - user is now logged in
              router.replace('/(tabs)/');
            }, 1500);
          }
        } else {
          setMessage('Invalid confirmation link.');
        }
      } catch (error) {
        console.error('Confirmation error:', error);
        setMessage('Something went wrong. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    confirmEmail();
  }, [token_hash, type]);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {loading && <ActivityIndicator size="large" color="#007bff" />}
        <Text style={styles.message}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  message: {
    fontSize: 16,
    color: '#495057',
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 22,
  },
});
