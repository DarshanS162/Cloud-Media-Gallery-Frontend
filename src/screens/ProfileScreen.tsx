import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useApp } from '../store/AppContext';

export function ProfileScreen() {
  const { session, logout, isOnline, updateProfile } = useApp();
  const userName = session?.user.name ?? 'Guest User';
  const userEmail = session?.user.email ?? 'No email';
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(userName);
  const [email, setEmail] = useState(userEmail);
  const [saving, setSaving] = useState(false);
  const initials = userName
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  React.useEffect(() => {
    setName(userName);
    setEmail(userEmail);
  }, [userName, userEmail]);

  const canSave = useMemo(() => {
    const nextName = name.trim();
    const nextEmail = email.trim();
    const emailValid = /\S+@\S+\.\S+/.test(nextEmail);
    return (
      isOnline &&
      !saving &&
      nextName.length > 1 &&
      emailValid &&
      (nextName !== userName || nextEmail !== userEmail)
    );
  }, [email, isOnline, name, saving, userEmail, userName]);

  const handleSave = async () => {
    try {
      setSaving(true);
      await updateProfile(name, email);
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully.');
    } catch (e) {
      Alert.alert('Update failed', e instanceof Error ? e.message : 'Please try again');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        {isEditing ? (
          <>
            <TextInput
              value={name}
              onChangeText={setName}
              style={styles.input}
              placeholder="Name"
              editable={!saving}
            />
            <TextInput
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              placeholder="Email"
              keyboardType="email-address"
              autoCapitalize="none"
              editable={!saving}
            />
          </>
        ) : (
          <>
            <Text style={styles.name}>{userName}</Text>
            <Text style={styles.email}>{userEmail}</Text>
          </>
        )}

        {/* <View style={styles.statusWrap}>
          <View style={[styles.statusDot, { backgroundColor: isOnline ? '#16a34a' : '#dc2626' }]} />
          <Text style={[styles.statusText, { color: isOnline ? '#166534' : '#991b1b' }]}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
        </View> */}

        {isEditing ? (
          <View style={styles.row}>
            <Pressable
              style={[styles.secondaryButton, saving && styles.disabledButton]}
              onPress={() => {
                setName(userName);
                setEmail(userEmail);
                setIsEditing(false);
              }}
              disabled={saving}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.primaryButtonInline, (!canSave || saving) && styles.disabledButton]}
              onPress={handleSave}
              disabled={!canSave || saving}
            >
              <Text style={styles.primaryButtonText}>{saving ? 'Saving...' : 'Save changes'}</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <Pressable
              style={[styles.primaryButton, !isOnline && styles.disabledButton]}
              onPress={() => setIsEditing(true)}
              disabled={!isOnline}
            >
              <Text style={styles.primaryButtonText}>Edit profile</Text>
            </Pressable>

            <Pressable style={styles.logoutButton} onPress={() => logout()}>
              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 24,
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0f172a',
  },
  email: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 2,
  },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    marginTop: 8,
    color: '#0f172a',
    backgroundColor: '#fff',
  },
  statusWrap: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eef2ff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
  },
  row: {
    marginTop: 20,
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  primaryButton: {
    marginTop: 20,
    width: '100%',
    backgroundColor: '#2563eb',
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 12,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
  primaryButtonInline: {
    flex: 1,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 12,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#e2e8f0',
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 12,
  },
  secondaryButtonText: {
    color: '#1e293b',
    fontWeight: '700',
    fontSize: 15,
  },
  disabledButton: {
    opacity: 0.5,
  },
  logoutButton: {
    marginTop: 10,
    width: '100%',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    alignItems: 'center',
    paddingVertical: 12,
  },
  logoutText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 15,
  },
});
