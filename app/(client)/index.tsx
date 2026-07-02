// @ts-nocheck
import { useEffect, useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native'
import { router } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { Booking } from '../../lib/types'

const STATUS_COLORS: Record<string, string> = {
  requested: '#ffd700',
  assigned: '#00d28e',
  in_progress: '#4da6ff',
  completed: '#888',
}

export default function ClientDashboard() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: customer } = await supabase.from('customers').select('id').eq('profile_id', user.id).single()
    if (!customer) { setLoading(false); return }
    const { data } = await supabase.from('bookings').select('*').eq('customer_id', customer.id).order('scheduled_date', { ascending: false })
    if (data) setBookings(data)
    setLoading(false)
  }

  if (loading) return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0a0a0a' }}><ActivityIndicator color="#00d28e" /></View>

  return (
    <View style={{ flex: 1, backgroundColor: '#0a0a0a', paddingHorizontal: 16, paddingTop: 8 }}>
      <TouchableOpacity
        onPress={() => router.push('/book')}
        style={{ backgroundColor: '#00d28e', borderRadius: 14, padding: 16, alignItems: 'center', marginBottom: 20 }}
      >
        <Text style={{ color: '#0a0a0a', fontWeight: '700', fontSize: 16 }}>+ Book a Cleaner</Text>
      </TouchableOpacity>

      <FlatList
        data={bookings}
        keyExtractor={b => b.id}
        ListHeaderComponent={() => (
          bookings.length > 0 && <Text style={{ color: '#888', fontSize: 12, fontWeight: '600', marginBottom: 10 }}>YOUR BOOKINGS</Text>
        )}
        renderItem={({ item: b }) => (
          <View style={{ backgroundColor: '#111', borderColor: '#1a1a1a', borderWidth: 1, borderRadius: 14, padding: 16, marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: '600' }}>{new Date(b.scheduled_date).toLocaleDateString()}</Text>
              <Text style={{ color: '#00d28e', fontWeight: '700' }}>${b.amount}</Text>
            </View>
            {b.address && <Text style={{ color: '#888', fontSize: 13 }}>{b.address}</Text>}
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 8 }}>
              <View style={{ backgroundColor: `${STATUS_COLORS[b.status]}20`, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ color: STATUS_COLORS[b.status], fontSize: 11, fontWeight: '600' }}>{b.status}</Text>
              </View>
              <View style={{ backgroundColor: `${b.escrow_status === 'released' ? '#00d28e' : '#ffd700'}20`, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 }}>
                <Text style={{ color: b.escrow_status === 'released' ? '#00d28e' : '#ffd700', fontSize: 11, fontWeight: '600' }}>Escrow: {b.escrow_status}</Text>
              </View>
            </View>
          </View>
        )}
        ListEmptyComponent={() => (
          <View style={{ alignItems: 'center', paddingVertical: 60 }}>
            <Text style={{ fontSize: 40, opacity: 0.3 }}>🏠</Text>
            <Text style={{ color: '#555', marginTop: 12, marginBottom: 20 }}>No bookings yet</Text>
            <TouchableOpacity onPress={() => router.push('/book')} style={{ backgroundColor: '#00d28e', borderRadius: 10, paddingHorizontal: 24, paddingVertical: 12 }}>
              <Text style={{ color: '#0a0a0a', fontWeight: '700' }}>Book Now</Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  )
}
