import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import { AuthStackParamList } from '../navigation/types';
import { useApp } from '../store/AppContext';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export function RegisterScreen({ navigation }: Props) {
  const { register } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const submit = async () => {
    try {
      setSubmitting(true);
      await register(name.trim(), email.trim(), password);
      Alert.alert('Success', 'Account created successfully. Please login.');
      navigation.goBack();
    } catch (e) {
      Alert.alert('Register failed', e instanceof Error ? e.message : 'Try again');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.slogan}>your media in{'\n'}safe hands.</Text>
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Sign up to get started</Text>
        </View>

        {/* Form */}
        <View style={styles.form}>
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Full name</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              style={[styles.input, focusedField === 'name' && styles.inputFocused]}
              placeholder="John Doe"
              placeholderTextColor="#B0B0B8"
              autoCapitalize="words"
              onFocus={() => setFocusedField('name')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              style={[styles.input, focusedField === 'email' && styles.inputFocused]}
              placeholder="you@example.com"
              placeholderTextColor="#B0B0B8"
              autoCapitalize="none"
              keyboardType="email-address"
              onFocus={() => setFocusedField('email')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              style={[styles.input, focusedField === 'password' && styles.inputFocused]}
              placeholder="••••••••"
              placeholderTextColor="#B0B0B8"
              secureTextEntry
              onFocus={() => setFocusedField('password')}
              onBlur={() => setFocusedField(null)}
            />
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.button,
              pressed && styles.buttonPressed,
              submitting && styles.buttonDisabled,
            ]}
            onPress={submit}
            disabled={submitting}
          >
            {submitting
              ? <ActivityIndicator color="#fff" size="small" />
              : <Text style={styles.buttonText}>Create account</Text>
            }
          </Pressable>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Pressable onPress={() => navigation.goBack()}>
            <Text style={styles.footerLink}>Sign in</Text>
          </Pressable>
        </View>

      </View>
    </KeyboardAvoidingView>
  );
}

const ACCENT = '#3D5AFE';

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: '#F7F7FA' },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 40,
    backgroundColor: '#F7F7FA',
  },

  /* Header */
  header: { alignItems: 'center', marginBottom: 40 },
  slogan: {
    fontSize: 32,
    fontWeight: '800',
    color: ACCENT,
    textAlign: 'center',
    letterSpacing: -1,
    lineHeight: 38,
    marginBottom: 20,
  },
  title: { fontSize: 26, fontWeight: '700', color: '#111118', letterSpacing: -0.5 },
  subtitle: { fontSize: 15, color: '#7A7A8C', marginTop: 6 },

  /* Form */
  form: { gap: 20 },
  fieldGroup: { gap: 7 },
  label: { fontSize: 13, fontWeight: '600', color: '#3A3A4A', letterSpacing: 0.1 },
  input: {
    height: 50,
    borderWidth: 1.5,
    borderColor: '#E2E2EC',
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#111118',
    backgroundColor: '#fff',
  },
  inputFocused: {
    borderColor: ACCENT,
    backgroundColor: '#fff',
  },
  button: {
    height: 52,
    backgroundColor: ACCENT,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    shadowColor: ACCENT,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  buttonPressed: { opacity: 0.88, transform: [{ scale: 0.985 }] },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },

  /* Footer */
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 36 },
  footerText: { fontSize: 14, color: '#7A7A8C' },
  footerLink: { fontSize: 14, color: ACCENT, fontWeight: '600' },
});