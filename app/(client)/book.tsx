import { useEffect, useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, FlatList, Alert, ActivityIndicator, ScrollView, Platform } from 'react-native'
import LoadingSkeleton from '../../components/LoadingSkeleton'
import { router } from 'expo-router'
import { supabase } from '../../lib/supabase'
import AsyncStorage from '@react-native-async-storage/async-storage'

const ROOMS = [
  { room: 'Kitchen', tasks: ['Countertops & surfaces', 'Sink & faucet', 'Stovetop & range', 'Microwave interior', 'Cabinet exteriors', 'Sweep & mop floor'] },
  { room: 'Bathroom', tasks: ['Toilet', 'Sink & vanity', 'Mirror', 'Shower/tub', 'Sweep & mop floor'] },
  { room: 'Living Room', tasks: ['Dust surfaces', 'Vacuum carpets', 'Wipe windowsills', 'Tidy cushions'] },
  { room: 'Bedroom', tasks: ['Make bed', 'Dust surfaces', 'Vacuum floor', 'Wipe windowsills'] },
]

export default function BookScreen() {
  const [step, setStep] = useState(0)
  const [cleaners, setCleaners] = useState<any[]>([])
  const [cleanersLoading, setCleanersLoading] = useState(true)
  const [selectedCleaner, setSelectedCleaner] = useState('')
  const [date, setDate] = useState('')
  const [address, setAddress] = useState('')
  const [hours, setHours] = useState(2)
  const [selectedRooms, setSelectedRooms] = useState(ROOMS.map(r => ({ room: r.room, tasks: r.tasks.map(t => ({ task: t, checked: true })) })))
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadCleaners()
    restoreDraft()
  }, [])

  useEffect(() => {
    AsyncStorage.setItem('booking_draft', JSON.stringify({
      selectedCleaner, date, address, hours, selectedRooms, step,
    })).catch(() => {})
  }, [selectedCleaner, date, address, hours, selectedRooms, step])

  async function restoreDraft() {
    try {
      const json = await AsyncStorage.getItem('booking_draft')
      if (json) {
        const d = JSON.parse(json)
        if (d.selectedCleaner) setSelectedCleaner(d.selectedCleaner)
        if (d.date) setDate(d.date)
        if (d.address) setAddress(d.address)
        if (d.hours) setHours(d.hours)
        if (d.selectedRooms) setSelectedRooms(d.selectedRooms)
        if (d.step !== undefined) setStep(d.step)
      }
    } catch {}
  }

  async function loadCleaners() {
    setCleanersLoading(true)
    const { data } = await supabase.from('cleaners').select('*').eq('verified', true).eq('active', true)
    if (data) setCleaners(data)
    setCleanersLoading(false)
  }

  const toggleTask = (ri: number, ti: number) => {
    const copy = [...selectedRooms]
    copy[ri].tasks[ti].checked = !copy[ri].tasks[ti].checked
    setSelectedRooms(copy)
  }

  async function book() {
    if (!selectedCleaner || !date || !address) return
    setSubmitting(true)

    const cleaner = cleaners.find(c => c.id === selectedCleaner)
    const rate = cleaner?.hourly_rate || 50
    const total = rate * hours
    const fee = Math.round(total * 0.15)
    const cleanerCut = total - fee

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data: customer } = await supabase.from('customers').select('id').eq('profile_id', user.id).maybeSingle()
    let customerId = customer?.id
    if (!customerId) {
      const { data: newC } = await supabase.from('customers').insert({ profile_id: user.id }).select('id').single()
      if (newC) customerId = newC.id
    }

    const { data: booking } = await supabase.from('bookings').insert({
      customer_id: customerId,
      cleaner_id: selectedCleaner,
      scheduled_date: date,
      duration: hours,
      amount: Math.round(total),
      platform_fee: fee,
      cleaner_amount: Math.round(cleanerCut),
      address,
      status: 'requested',
      escrow_status: 'held',
      inspection_status: 'pending',
      recovery_status: 'none',
    }).select('id').single()

    if (booking) {
      const tasks = selectedRooms.flatMap(r =>
        r.tasks.filter(t => t.checked).map(t => ({ booking_id: booking.id, room: r.room, task: t.task }))
      )
      if (tasks.length > 0) await supabase.from('booking_tasks').insert(tasks)
    }

    await AsyncStorage.removeItem('booking_draft').catch(() => {})

    setSubmitting(false)
    Alert.alert('Success', 'Booking requested!', [{ text: 'OK', onPress: () => router.back() }])
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#0a0a0a', paddingHorizontal: 16 }}>
      {step === 0 && (
        <View style={{ paddingTop: 8 }}>
          {cleanersLoading ? (
            <LoadingSkeleton type="list" />
          ) : (
            <>
          <Text style={{ color: '#888', fontSize: 13, marginBottom: 12 }}>Select a cleaner</Text>
          {cleaners.map(c => (
            <TouchableOpacity
              key={c.id}
              onPress={() => setSelectedCleaner(c.id)}
              style={{
                backgroundColor: selectedCleaner === c.id ? '#0d2a1f' : '#111',
                borderColor: selectedCleaner === c.id ? '#00d28e' : '#1a1a1a',
                borderWidth: 1, borderRadius: 14, padding: 16, marginBottom: 8,
              }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600' }}>{c.business || 'Cleaner'}</Text>
                <Text style={{ color: '#00d28e', fontWeight: '700' }}>${c.hourly_rate}/hr</Text>
              </View>
              <Text style={{ color: '#888', fontSize: 13, marginTop: 4 }}>⭐ {c.rating || '5.0'} · {c.completed_jobs || 0} jobs</Text>
            </TouchableOpacity>
          ))}

          <TextInput placeholder="Date & Time (YYYY-MM-DDTHH:mm)" placeholderTextColor="#555" value={date} onChangeText={setDate} style={{ backgroundColor: '#1a1a1a', borderColor: '#2a2a2a', borderWidth: 1, borderRadius: 12, padding: 14, color: '#fff', fontSize: 14, marginTop: 12 }} />
          <TextInput placeholder="Address" placeholderTextColor="#555" value={address} onChangeText={setAddress} style={{ backgroundColor: '#1a1a1a', borderColor: '#2a2a2a', borderWidth: 1, borderRadius: 12, padding: 14, color: '#fff', fontSize: 14, marginTop: 8 }} />

          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            {[1, 2, 3, 4].map(h => (
              <TouchableOpacity key={h} onPress={() => setHours(h)} style={{
                flex: 1, padding: 12, borderRadius: 10, alignItems: 'center',
                backgroundColor: hours === h ? '#00d28e' : '#1a1a1a',
              }}>
                <Text style={{ color: hours === h ? '#0a0a0a' : '#888', fontWeight: '600' }}>{h}h</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity onPress={() => setStep(1)} disabled={!selectedCleaner || !date || !address}
            style={{ backgroundColor: '#00d28e', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 20, opacity: (!selectedCleaner || !date || !address) ? 0.5 : 1 }}>
            <Text style={{ color: '#0a0a0a', fontWeight: '700', fontSize: 16 }}>Next: Tasks</Text>
          </TouchableOpacity>
            </>
          )}
        </View>
      )}

      {step === 1 && (
        <View style={{ paddingTop: 8 }}>
          <Text style={{ color: '#888', fontSize: 13, marginBottom: 16 }}>Select the rooms and tasks:</Text>
          {selectedRooms.map((r, ri) => (
            <View key={r.room} style={{ backgroundColor: '#0d0d0d', borderColor: '#1a1a1a', borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 10 }}>
              <Text style={{ color: '#00d28e', fontWeight: '700', fontSize: 14, marginBottom: 6 }}>{r.room}</Text>
              {r.tasks.map((t, ti) => (
                <TouchableOpacity key={t.task} onPress={() => toggleTask(ri, ti)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 }}>
                  <View style={{
                    width: 20, height: 20, borderRadius: 4, borderWidth: 2,
                    borderColor: t.checked ? '#00d28e' : '#333',
                    backgroundColor: t.checked ? '#00d28e' : 'transparent',
                    justifyContent: 'center', alignItems: 'center',
                  }}>
                    {t.checked && <Text style={{ color: '#0a0a0a', fontSize: 11, fontWeight: '700' }}>✓</Text>}
                  </View>
                  <Text style={{ color: t.checked ? '#fff' : '#555', fontSize: 13 }}>{t.task}</Text>
                </TouchableOpacity>
              ))}
            </View>
          ))}

          <View style={{ backgroundColor: '#111', borderRadius: 12, padding: 16, marginTop: 8 }}>
            <Text style={{ color: '#888', fontSize: 13 }}>Total: <Text style={{ color: '#00d28e', fontWeight: '700', fontSize: 18 }}>${((cleaners.find(c => c.id === selectedCleaner)?.hourly_rate || 50) * hours).toFixed(0)}</Text></Text>
            <Text style={{ color: '#555', fontSize: 12, marginTop: 2 }}>{selectedRooms.reduce((s, r) => s + r.tasks.filter(t => t.checked).length, 0)} tasks</Text>
          </View>

          <TouchableOpacity onPress={book} disabled={submitting}
            style={{ backgroundColor: '#00d28e', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 16, opacity: submitting ? 0.5 : 1 }}>
            <Text style={{ color: '#0a0a0a', fontWeight: '700', fontSize: 16 }}>{submitting ? 'Booking...' : 'Confirm Booking'}</Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setStep(0)} style={{ padding: 12, alignItems: 'center', marginTop: 4 }}>
            <Text style={{ color: '#888', fontSize: 14 }}>← Back</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  )
}
