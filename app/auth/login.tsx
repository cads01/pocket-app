import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert } from 'react-native'
import { Link, router } from 'expo-router'
import { supabase } from '../../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin() {
    setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setLoading(false)
    if (error) {
      Alert.alert('Error', error.message)
      return
    }
    router.replace('/(cleaner)')
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: '#0a0a0a' }}>
      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 24 }}>
        <Text style={{ fontSize: 32, fontWeight: '700', color: '#fff', textAlign: 'center', marginBottom: 4 }}>
          Pocket <Text style={{ color: '#00d28e' }}>Admin</Text>
        </Text>
        <Text style={{ color: '#888', textAlign: 'center', marginBottom: 40, fontSize: 14 }}>
          Sign in to your account
        </Text>

        <TextInput
          placeholder="Email"
          placeholderTextColor="#555"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          style={{ backgroundColor: '#1a1a1a', borderColor: '#2a2a2a', borderWidth: 1, borderRadius: 12, padding: 14, color: '#fff', fontSize: 15, marginBottom: 12 }}
        />
        <TextInput
          placeholder="Password"
          placeholderTextColor="#555"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          style={{ backgroundColor: '#1a1a1a', borderColor: '#2a2a2a', borderWidth: 1, borderRadius: 12, padding: 14, color: '#fff', fontSize: 15, marginBottom: 24 }}
        />

        <TouchableOpacity
          onPress={handleLogin}
          disabled={loading}
          style={{ backgroundColor: '#00d28e', borderRadius: 12, padding: 16, alignItems: 'center', opacity: loading ? 0.5 : 1 }}
        >
          <Text style={{ color: '#0a0a0a', fontWeight: '700', fontSize: 16 }}>
            {loading ? 'Signing in...' : 'Sign in'}
          </Text>
        </TouchableOpacity>

        <Link href="/auth/signup" style={{ textAlign: 'center', color: '#888', marginTop: 20, fontSize: 14 }}>
          Don't have an account? <Text style={{ color: '#00d28e' }}>Sign up</Text>
        </Link>
      </View>
    </KeyboardAvoidingView>
  )
}
