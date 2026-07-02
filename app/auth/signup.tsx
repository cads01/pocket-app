import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, ScrollView } from 'react-native'
import { Link, router } from 'expo-router'
import { supabase } from '../../lib/supabase'

export default function Signup() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<'cleaner' | 'customer'>('cleaner')
  const [loading, setLoading] = useState(false)

  async function handleSignup() {
    setLoading(true)
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, role } },
    })
    setLoading(false)
    if (error) { Alert.alert('Error', error.message); return }
    if (data.user) {
      await supabase.from('profiles').insert({
        id: data.user.id, email, name, role,
      })
      if (role === 'cleaner') {
        await supabase.from('cleaners').insert({
          profile_id: data.user.id,
          business: name + "'s Cleaning",
          services: ['standard'],
        })
      } else {
        await supabase.from('customers').insert({ profile_id: data.user.id })
      }
    }
    router.replace('/(cleaner)')
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1, backgroundColor: '#0a0a0a' }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24 }}>
        <Text style={{ fontSize: 32, fontWeight: '700', color: '#fff', textAlign: 'center', marginBottom: 4 }}>
          Pocket <Text style={{ color: '#00d28e' }}>Admin</Text>
        </Text>
        <Text style={{ color: '#888', textAlign: 'center', marginBottom: 32, fontSize: 14 }}>
          Create your account
        </Text>

        <TextInput placeholder="Full Name" placeholderTextColor="#555" value={name} onChangeText={setName}
          style={{ backgroundColor: '#1a1a1a', borderColor: '#2a2a2a', borderWidth: 1, borderRadius: 12, padding: 14, color: '#fff', fontSize: 15, marginBottom: 12 }} />
        <TextInput placeholder="Email" placeholderTextColor="#555" value={email} onChangeText={setEmail}
          autoCapitalize="none" keyboardType="email-address"
          style={{ backgroundColor: '#1a1a1a', borderColor: '#2a2a2a', borderWidth: 1, borderRadius: 12, padding: 14, color: '#fff', fontSize: 15, marginBottom: 12 }} />
        <TextInput placeholder="Password (6+ chars)" placeholderTextColor="#555" value={password} onChangeText={setPassword}
          secureTextEntry
          style={{ backgroundColor: '#1a1a1a', borderColor: '#2a2a2a', borderWidth: 1, borderRadius: 12, padding: 14, color: '#fff', fontSize: 15, marginBottom: 20 }} />

        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 24 }}>
          {(['cleaner', 'customer'] as const).map(r => (
            <TouchableOpacity
              key={r}
              onPress={() => setRole(r)}
              style={{
                flex: 1, padding: 14, borderRadius: 12, alignItems: 'center',
                backgroundColor: role === r ? '#00d28e' : '#1a1a1a',
                borderWidth: 1, borderColor: role === r ? '#00d28e' : '#2a2a2a',
              }}
            >
              <Text style={{ color: role === r ? '#0a0a0a' : '#888', fontWeight: '600', fontSize: 14 }}>
                {r === 'cleaner' ? '🧹 Cleaner' : '👤 Customer'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity onPress={handleSignup} disabled={loading}
          style={{ backgroundColor: '#00d28e', borderRadius: 12, padding: 16, alignItems: 'center', opacity: loading ? 0.5 : 1 }}>
          <Text style={{ color: '#0a0a0a', fontWeight: '700', fontSize: 16 }}>
            {loading ? 'Creating...' : 'Create account'}
          </Text>
        </TouchableOpacity>

        <Link href="/auth/login" style={{ textAlign: 'center', color: '#888', marginTop: 20, fontSize: 14 }}>
          Already have an account? <Text style={{ color: '#00d28e' }}>Sign in</Text>
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
