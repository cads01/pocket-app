import { Stack } from 'expo-router'
import { View, Text, TouchableOpacity } from 'react-native'
import { supabase } from '../../lib/supabase'
import { router } from 'expo-router'

export default function CleanerLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#0a0a0a' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '600' },
        contentStyle: { backgroundColor: '#0a0a0a' },
        headerRight: () => (
          <TouchableOpacity onPress={async () => { await supabase.auth.signOut(); router.replace('/auth/login') }} style={{ marginRight: 16 }}>
            <Text style={{ color: '#ff5050', fontSize: 13 }}>Sign Out</Text>
          </TouchableOpacity>
        ),
      }}
    >
      <Stack.Screen name="index" options={{ title: 'My Jobs' }} />
      <Stack.Screen name="tasks" options={{ title: 'Tasks' }} />
    </Stack>
  )
}
