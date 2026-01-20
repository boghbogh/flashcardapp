import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { APP_PASSCODE, DEMO_PASSCODE } from '../config/settings';
import { signInAnonymousUser } from '../config/firebase';
import { colors } from '../utils/styles';
import { UserProvider, useUser, UserMode } from '../contexts/UserContext';

interface AuthGateProps {
  children: React.ReactNode;
}

const AUTH_STORAGE_KEY = 'flashcards_authenticated';
const USER_MODE_KEY = 'flashcards_user_mode';

function AuthGateInner({ children }: AuthGateProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(true);
  const { setUserMode } = useUser();

  useEffect(() => {
    // Check if already authenticated in this session
    const checkAuth = async () => {
      if (Platform.OS === 'web') {
        const authenticated = sessionStorage.getItem(AUTH_STORAGE_KEY);
        const savedMode = sessionStorage.getItem(USER_MODE_KEY) as UserMode;
        if (authenticated === 'true') {
          // Re-establish Firebase anonymous auth
          await signInAnonymousUser();
          if (savedMode) {
            setUserMode(savedMode);
          }
          setIsAuthenticated(true);
        }
      }
      setIsChecking(false);
    };
    checkAuth();
  }, []);

  const handleSubmit = async () => {
    let mode: UserMode | null = null;
    
    if (passcode === APP_PASSCODE) {
      mode = 'admin';
    } else if (passcode === DEMO_PASSCODE) {
      mode = 'demo';
    }
    
    if (mode) {
      // Sign in anonymously to Firebase
      await signInAnonymousUser();
      setUserMode(mode);
      setIsAuthenticated(true);
      setError('');
      // Store in session storage (resets when browser tab closes)
      if (Platform.OS === 'web') {
        sessionStorage.setItem(AUTH_STORAGE_KEY, 'true');
        sessionStorage.setItem(USER_MODE_KEY, mode);
      }
    } else {
      setError('Incorrect passcode');
      setPasscode('');
    }
  };

  const handleKeyPress = (e: any) => {
    if (e.nativeEvent.key === 'Enter') {
      handleSubmit();
    }
  };

  if (isChecking) {
    return null;
  }

  if (isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <Text style={styles.title}>Chinese Flashcards</Text>
        <Text style={styles.subtitle}>Enter passcode to continue</Text>

        <TextInput
          style={styles.input}
          value={passcode}
          onChangeText={(text) => {
            setPasscode(text);
            setError('');
          }}
          onKeyPress={handleKeyPress}
          onSubmitEditing={handleSubmit}
          placeholder="Enter passcode"
          placeholderTextColor={colors.textLight}
          secureTextEntry
          autoFocus
          autoCapitalize="none"
          autoCorrect={false}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Text style={styles.hint}>Press Enter to submit</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

export function AuthGate({ children }: AuthGateProps) {
  return (
    <UserProvider>
      <AuthGateInner>{children}</AuthGateInner>
    </UserProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '100%',
    maxWidth: 400,
    padding: 32,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: 32,
  },
  input: {
    width: '100%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    color: colors.text,
    textAlign: 'center',
  },
  error: {
    color: colors.error,
    fontSize: 14,
    marginTop: 12,
  },
  hint: {
    color: colors.textLight,
    fontSize: 13,
    marginTop: 16,
  },
});
