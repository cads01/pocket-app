// @ts-nocheck
import { useEffect, useState, useRef } from 'react'
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native'
import { router } from 'expo-router'
import * as Location from 'expo-location'
import { supabase } from '../../lib/supabase'
import { Booking } from '../../lib/types'

export default function CleanerDashboard() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [cleanerId, setCleanerId] = useState<string | null>(null)
  const locationInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    load()
    return () => {
      if (locationInterval.current) clearInterval(locationInterval.current)
    }
  }, [])

  async function startLocationTracking(cleaner_id: string) {
    const { status } = await Location.requestForegroundPermissionsAsync()
    if (status !== 'granted') return

    const sendLocation = async () => {
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })
        await supabase.from('cleaner_locations').upsert({
          cleaner_id,
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'cleaner_id' })
      } catch {}
    }

    await sendLocation()
    locationInterval.current = setInterval(sendLocation, 30000)
  }

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: cleaner } = await supabase.from('cleaners').select('id').eq('profile_id', user.id).single()
    if (!cleaner) { setLoading(false); return }

    setCleanerId(cleaner.id)
    startLocationTracking(cleaner.id)

    const { data } = await supabase
      .from('bookings')
      .select('*')
      .eq('cleaner_id', cleaner.id)
      .order('scheduled_date', { ascending: true })
    if (data) setBookings(data)
    setLoading(false)
  }

  async function updateStatus(id: string, status: string) {
    await supabase.from('bookings').update({ status }).eq('id', id)
    load()
  }

  if (loading) return <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0a0a0a' }}><ActivityIndicator color="#00d28e" /></View>

  const upcoming = bookings.filter(b => b.status === 'assigned' || b.status === 'in_progress')
  const history = bookings.filter(b => b.status === 'completed' || b.status === 'reviewed')

  return (
    <View style={{ flex: 1, backgroundColor: '#0a0a0a', paddingHorizontal: 16, paddingTop: 8 }}>
      <FlatList
        data={upcoming}
        keyExtractor={b => b.id}
        ListHeaderComponent={() => (
          <>
            {upcoming.length === 0 && history.length === 0 && (
              <View style={{ alignItems: 'center', paddingVertical: 60 }}>
                <Text style={{ fontSize: 40, opacity: 0.3 }}>🧹</Text>
                <Text style={{ color: '#555', marginTop: 12 }}>No bookings yet</Text>
              </View>
            )}
            {upcoming.length > 0 && (
              <Text style={{ color: '#888', fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12, marginTop: 8 }}>Upcoming Jobs</Text>
            )}
          </>
        )}
        renderItem={({ item: b }) => (
          <TouchableOpacity
            onPress={() => router.push({ pathname: '/tasks', params: { bookingId: b.id } })}
            style={{ backgroundColor: '#111', borderColor: '#1a1a1a', borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 8 }}
          >
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text style={{ color: '#00d28e', fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                {b.status === 'in_progress' ? 'In Progress' : 'Upcoming'}
              </Text>
              <Text style={{ color: '#00d28e', fontSize: 15, fontWeight: '700' }}>${b.amount}</Text>
            </View>
            <Text style={{ color: '#fff', fontSize: 14 }}>{new Date(b.scheduled_date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</Text>
            <Text style={{ color: '#888', fontSize: 13, marginTop: 2 }}>{b.address || 'Address TBD'}</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
              {b.status === 'assigned' && (
                <TouchableOpacity onPress={() => updateStatus(b.id, 'in_progress')} style={{ flex: 1, backgroundColor: '#00d28e', borderRadius: 10, padding: 12, alignItems: 'center' }}>
                  <Text style={{ color: '#0a0a0a', fontWeight: '700', fontSize: 13 }}>Check In</Text>
                </TouchableOpacity>
              )}
              {b.status === 'in_progress' && (
                <TouchableOpacity onPress={() => updateStatus(b.id, 'completed')} style={{ flex: 1, backgroundColor: '#00d28e', borderRadius: 10, padding: 12, alignItems: 'center' }}>
                  <Text style={{ color: '#0a0a0a', fontWeight: '700', fontSize: 13 }}>Complete Job</Text>
                </TouchableOpacity>
              )}
            </View>
          </TouchableOpacity>
        )}
        ListFooterComponent={() => (
          <>
            {history.length > 0 && (
              <>
                <Text style={{ color: '#888', fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1, marginTop: 20, marginBottom: 12 }}>History</Text>
                {history.map(b => (
                  <View key={b.id} style={{ backgroundColor: '#111', borderColor: '#1a1a1a', borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 6, opacity: 0.6 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ color: '#fff', fontSize: 13 }}>{new Date(b.scheduled_date).toLocaleDateString()}</Text>
                      <Text style={{ color: '#00d28e', fontSize: 13 }}>${b.amount}</Text>
                    </View>
                    <Text style={{ color: '#555', fontSize: 12, marginTop: 4 }}>Completed</Text>
                  </View>
                ))}
              </>
            )}
          </>
        )}
      />
    </View>
  )
}
