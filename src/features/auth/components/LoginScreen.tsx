import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { signInWithGoogle } from '../services/authService';
import { colors } from '@/constants/theme';
import { Icon } from '@/shared/components/Icon';

export function LoginScreen() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn() {
    setLoading(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err: any) {
      console.error('signInWithGoogle failed', err);
      setError(err?.message || 'Falha ao autenticar. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 32,
      }}
    >
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 20,
          backgroundColor: colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 24,
        }}
      >
        <Icon name="piggy-bank" size={36} color="#FFFFFF" />
      </View>

      <Text style={{ fontSize: 28, fontWeight: '700', color: colors.onSurface, marginBottom: 8 }}>
        Get My Finances
      </Text>
      <Text style={{ fontSize: 15, color: colors.onSurfaceVariant, marginBottom: 48, textAlign: 'center' }}>
        Gestão de finanças pessoais
      </Text>

      {loading ? (
        <ActivityIndicator color={colors.primary} size="large" />
      ) : (
        <Pressable
          onPress={handleSignIn}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            backgroundColor: colors.surfaceLowest,
            borderWidth: 1,
            borderColor: colors.outlineVariant,
            borderRadius: 100,
            paddingVertical: 14,
            paddingHorizontal: 24,
            width: '100%',
            maxWidth: 320,
            justifyContent: 'center',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 2,
          }}
        >
          <Icon name="google" size={22} color="#4285F4" />
          <Text style={{ fontSize: 15, fontWeight: '600', color: colors.onSurface }}>
            Entrar com Google
          </Text>
        </Pressable>
      )}

      {error && (
        <Text style={{ fontSize: 13, color: colors.error, marginTop: 16, textAlign: 'center' }}>
          {error}
        </Text>
      )}
    </View>
  );
}
