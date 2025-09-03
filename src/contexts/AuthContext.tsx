import { Session, User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, firstName: string, lastName: string, inviteCode?: string) => Promise<{ error?: any }>;
  signIn: (email: string, password: string) => Promise<{ error?: any }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  signUp: async () => ({ error: null }),
  signIn: async () => ({ error: null }),
  signOut: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth event:', event);
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);

        // Handle email confirmation
        if (event === 'SIGNED_IN' && session?.user) {
          console.log('User signed in:', session.user.email);
          
          // If user just confirmed email, handle any pending friend requests
          if (session.user.email_confirmed_at) {
            console.log('User email confirmed');
          }
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, firstName: string, lastName: string, inviteCode?: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) return { error };

      // Create user profile in our custom users table
      if (data.user) {
        const { error: profileError } = await supabase
          .from('users')
          .insert({
            id: data.user.id,
            email: data.user.email!,
            first_name: firstName,
            last_name: lastName,
          });

        if (profileError) {
          console.error('Profile creation error:', profileError);
          return { error: profileError };
        }

        // If there's an invite code, handle the friend request
        if (inviteCode) {
          try {
            console.log('Processing invite code:', inviteCode);
            
            // Find the invitation by referral_code (matching your database structure)
            const { data: invitation, error: inviteError } = await supabase
              .from('invitations')
              .select('*')
              .eq('referral_code', inviteCode)
              .eq('status', 'pending')
              .single();

            if (inviteError || !invitation) {
              console.error('Invalid invite code:', inviteError);
              // Don't fail signup for invalid invite code
            } else {
              console.log('Found valid invitation:', invitation);
              
              // Create friendship and update invitation
              const { error: friendshipError } = await supabase
                .from('friendships')
                .insert({
                  requester_id: invitation.inviter_id,
                  addressee_id: data.user.id,
                  status: 'pending'
                });

              if (friendshipError) {
                console.error('Friendship creation error:', friendshipError);
              } else {
                console.log('Friendship created successfully');
                
                // Mark invitation as accepted (keeping your existing status values)
                const { error: updateError } = await supabase
                  .from('invitations')
                  .update({ 
                    status: 'accepted'
                  })
                  .eq('id', invitation.id);

                if (updateError) {
                  console.error('Invitation update error:', updateError);
                } else {
                  console.log('Invitation marked as accepted');
                }
              }
            }
          } catch (inviteHandlingError) {
            console.error('Error handling invite code:', inviteHandlingError);
            // Don't fail signup for invite handling errors
          }
        }
      }

      return { error: null };
    } catch (error) {
      return { error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return { error };
    } catch (error) {
      return { error };
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Sign out error:', error);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};