// @ts-nocheck
import { useEffect, useState } from 'react'
import { View, Text, FlatList, TouchableOpacity, Alert, ActivityIndicator } from 'react-native'
import { useLocalSearchParams } from 'expo-router'
import { supabase } from '../../lib/supabase'
import { BookingTask } from '../../lib/types'

export default function TasksScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>()
  const [tasks, setTasks] = useState<BookingTask[]>([])

  useEffect(() => {
    if (bookingId) load()
  }, [bookingId])

  async function load() {
    const { data } = await supabase.from('booking_tasks').select('*').eq('booking_id', bookingId).order('sort_order')
    if (data) setTasks(data)
  }

  async function toggleTask(id: string, current: boolean) {
    await supabase.from('booking_tasks').update({
      is_completed: !current,
      completed_at: !current ? new Date().toISOString() : null,
    }).eq('id', id)
    load()
  }

  const rooms = [...new Set(tasks.map(t => t.room))]
  const completed = tasks.filter(t => t.is_completed).length

  return (
    <View style={{ flex: 1, backgroundColor: '#0a0a0a', paddingHorizontal: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16, marginTop: 8 }}>
        <Text style={{ color: '#888', fontSize: 13 }}>{completed}/{tasks.length} tasks</Text>
        <Text style={{ color: completed === tasks.length ? '#00d28e' : '#ffd700', fontSize: 13, fontWeight: '600' }}>
          {completed === tasks.length ? '✓ Complete' : `${Math.round((completed / tasks.length) * 100)}%`}
        </Text>
      </View>

      <FlatList
        data={rooms}
        keyExtractor={r => r}
        renderItem={({ item: room }) => (
          <View style={{ marginBottom: 20 }}>
            <Text style={{ color: '#00d28e', fontSize: 16, fontWeight: '700', marginBottom: 8 }}>{room}</Text>
            {tasks.filter(t => t.room === room).map(t => (
              <TouchableOpacity
                key={t.id}
                onPress={() => toggleTask(t.id, t.is_completed)}
                style={{
                  flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 12,
                  backgroundColor: '#111', borderRadius: 10, marginBottom: 4,
                }}
              >
                <View style={{
                  width: 22, height: 22, borderRadius: 6, borderWidth: 2,
                  borderColor: t.is_completed ? '#00d28e' : '#333',
                  backgroundColor: t.is_completed ? '#00d28e' : 'transparent',
                  justifyContent: 'center', alignItems: 'center',
                }}>
                  {t.is_completed && <Text style={{ color: '#0a0a0a', fontSize: 12, fontWeight: '700' }}>✓</Text>}
                </View>
                <Text style={{ color: t.is_completed ? '#555' : '#fff', fontSize: 14, flex: 1 }}>{t.task}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        ListEmptyComponent={() => (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
            <Text style={{ color: '#555' }}>No tasks for this booking</Text>
          </View>
        )}
      />
    </View>
  )
}
