// @ts-nocheck
import { useEffect, useState, useRef } from 'react'
import { View, Text, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator, ScrollView, Dimensions, Modal, Animated, PanResponder } from 'react-native'
import LoadingSkeleton from '../../components/LoadingSkeleton'
import { useLocalSearchParams } from 'expo-router'
import * as ImagePicker from 'expo-image-picker'
import { supabase } from '../../lib/supabase'
import { BookingTask } from '../../lib/types'

function TaskRow({ task, onToggle, onLongPress, showCamera, onTakePhoto }: {
  task: BookingTask
  onToggle: () => void
  onLongPress: () => void
  showCamera: boolean
  onTakePhoto: () => void
}) {
  const translateX = useRef(new Animated.Value(0)).current
  const opacity = useRef(new Animated.Value(1)).current
  const onToggleRef = useRef(onToggle)
  onToggleRef.current = onToggle

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 10 && Math.abs(gs.dx) > Math.abs(gs.dy),
      onPanResponderMove: (_, gs) => {
        if (gs.dx > 0) {
          translateX.setValue(Math.min(gs.dx, 120))
          opacity.setValue(1 - Math.min(gs.dx / 300, 0.2))
        }
      },
      onPanResponderRelease: (_, gs) => {
        if (gs.dx > 80) onToggleRef.current()
        Animated.parallel([
          Animated.spring(translateX, { toValue: 0, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }),
        ]).start()
      },
      onPanResponderTerminate: () => {
        Animated.parallel([
          Animated.spring(translateX, { toValue: 0, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }),
        ]).start()
      },
    })
  ).current

  return (
    <Animated.View style={{ transform: [{ translateX }], opacity }} {...panResponder.panHandlers}>
      <TouchableOpacity
        onPress={onToggle}
        onLongPress={onLongPress}
        activeOpacity={0.7}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingVertical: 14,
          paddingHorizontal: 16,
          backgroundColor: task.is_completed ? '#0d2a1f' : '#111',
          borderRadius: 12,
          marginBottom: 4,
          borderWidth: 1,
          borderColor: task.is_completed ? '#1a3a2f' : '#1a1a1a',
        }}
      >
        <View style={{
          width: 24, height: 24, borderRadius: 8, borderWidth: 2,
          borderColor: task.is_completed ? '#00d28e' : '#333',
          backgroundColor: task.is_completed ? '#00d28e' : 'transparent',
          justifyContent: 'center', alignItems: 'center',
        }}>
          {task.is_completed ? <Text style={{ color: '#0a0a0a', fontSize: 13, fontWeight: '700' }}>✓</Text> : null}
        </View>
        <Text style={{ color: task.is_completed ? '#888' : '#fff', fontSize: 15, flex: 1 }}>{task.task}</Text>
        {showCamera && (
          <TouchableOpacity
            onPress={onTakePhoto}
            style={{ backgroundColor: '#1a1a1a', borderRadius: 8, padding: 6 }}
          >
            <Text style={{ color: '#00d28e', fontSize: 16 }}>📷</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    </Animated.View>
  )
}

export default function TasksScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>()
  const [tasks, setTasks] = useState<BookingTask[]>([])
  const [photos, setPhotos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [uploadingPhoto, setUploadingPhoto] = useState<string | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [swipedTask, setSwipedTask] = useState<string | null>(null)

  useEffect(() => {
    if (bookingId) load()
  }, [bookingId])

  async function load() {
    setLoading(true)
    const [tasksRes, photosRes] = await Promise.all([
      supabase.from('booking_tasks').select('*').eq('booking_id', bookingId).order('sort_order'),
      supabase.from('task_photos').select('*').eq('booking_id', bookingId).order('created_at'),
    ])
    if (tasksRes.data) setTasks(tasksRes.data)
    if (photosRes.data) setPhotos(photosRes.data)
    setLoading(false)
  }

  async function toggleTask(id: string, current: boolean) {
    await supabase.from('booking_tasks').update({
      is_completed: !current,
      completed_at: !current ? new Date().toISOString() : null,
    }).eq('id', id)
    load()
  }

  async function takePhoto(type: 'before' | 'after') {
    const { status } = await ImagePicker.requestCameraPermissionsAsync()
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera access is required for photos')
      return
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
      allowsEditing: false,
    })
    if (!result.canceled && result.assets[0]) {
      await uploadPhoto(result.assets[0].uri, type)
    }
  }

  async function uploadPhoto(uri: string, photoType: string) {
    setUploadingPhoto(photoType)
    try {
      const formData = new FormData()
      const filename = uri.split('/').pop() || 'photo.jpg'
      formData.append('file', { uri, type: 'image/jpeg', name: filename } as any)
      formData.append('booking_id', bookingId)
      formData.append('photo_type', photoType)

      const res = await fetch('https://pocket-admin-one.vercel.app/api/upload', {
        method: 'POST',
        body: formData,
        credentials: 'include',
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      load()
    } catch (err: any) {
      Alert.alert('Upload failed', err.message)
    }
    setUploadingPhoto(null)
  }

  const rooms = [...new Set(tasks.map(t => t.room))]
  const completed = tasks.filter(t => t.is_completed).length
  const beforePhotos = photos.filter(p => p.photo_type === 'before')
  const afterPhotos = photos.filter(p => p.photo_type === 'after')

  if (loading) return <View style={{ flex: 1, backgroundColor: '#0a0a0a' }}><LoadingSkeleton type="list" /></View>

  return (
    <View style={{ flex: 1, backgroundColor: '#0a0a0a' }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 40 }}>
        {/* Progress */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginVertical: 16 }}>
          <Text style={{ color: '#888', fontSize: 13 }}>{completed}/{tasks.length} tasks</Text>
          <Text style={{ color: completed === tasks.length ? '#00d28e' : '#ffd700', fontSize: 13, fontWeight: '600' }}>
            {completed === tasks.length ? 'All Complete ✓' : `${Math.round((completed / tasks.length) * 100)}%`}
          </Text>
        </View>

        {/* Before/After photo strip */}
        <View style={{ marginBottom: 20 }}>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
            <View style={{ flex: 1 }}>
              <TouchableOpacity
                onPress={() => takePhoto('before')}
                disabled={uploadingPhoto !== null}
                style={{ backgroundColor: '#111', borderRadius: 12, borderWidth: 1, borderColor: '#1a1a1a', padding: 12, alignItems: 'center', minHeight: 100, justifyContent: 'center' }}
              >
                {uploadingPhoto === 'before' ? (
                  <ActivityIndicator color="#00d28e" />
                ) : beforePhotos.length > 0 ? (
                  <View>
                    {beforePhotos.slice(-1).map(p => (
                      <TouchableOpacity key={p.id} onPress={() => setPhotoPreview(p.url)}>
                        <Image source={{ uri: p.url }} style={{ width: '100%', height: 80, borderRadius: 8 }} />
                      </TouchableOpacity>
                    ))}
                    <Text style={{ color: '#00d28e', fontSize: 11, textAlign: 'center', marginTop: 4 }}>{beforePhotos.length} photos</Text>
                  </View>
                ) : (
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ fontSize: 24, opacity: 0.3 }}>📷</Text>
                    <Text style={{ color: '#555', fontSize: 11, marginTop: 4 }}>Add Before Photo</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1 }}>
              <TouchableOpacity
                onPress={() => takePhoto('after')}
                disabled={uploadingPhoto !== null}
                style={{ backgroundColor: '#111', borderRadius: 12, borderWidth: 1, borderColor: '#1a1a1a', padding: 12, alignItems: 'center', minHeight: 100, justifyContent: 'center' }}
              >
                {uploadingPhoto === 'after' ? (
                  <ActivityIndicator color="#00d28e" />
                ) : afterPhotos.length > 0 ? (
                  <View>
                    {afterPhotos.slice(-1).map(p => (
                      <TouchableOpacity key={p.id} onPress={() => setPhotoPreview(p.url)}>
                        <Image source={{ uri: p.url }} style={{ width: '100%', height: 80, borderRadius: 8 }} />
                      </TouchableOpacity>
                    ))}
                    <Text style={{ color: '#00d28e', fontSize: 11, textAlign: 'center', marginTop: 4 }}>{afterPhotos.length} photos</Text>
                  </View>
                ) : (
                  <View style={{ alignItems: 'center' }}>
                    <Text style={{ fontSize: 24, opacity: 0.3 }}>📷</Text>
                    <Text style={{ color: '#555', fontSize: 11, marginTop: 4 }}>Add After Photo</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Task list by room */}
        {rooms.map(room => (
          <View key={room} style={{ marginBottom: 16 }}>
            <Text style={{ color: '#00d28e', fontSize: 16, fontWeight: '700', marginBottom: 8 }}>{room}</Text>
            {tasks.filter(t => t.room === room).map(t => (
              <TaskRow
                key={t.id}
                task={t}
                onToggle={() => toggleTask(t.id, t.is_completed)}
                onLongPress={() => setSwipedTask(swipedTask === t.id ? null : t.id)}
                showCamera={swipedTask === t.id}
                onTakePhoto={() => takePhoto(t.is_completed ? 'after' : 'before')}
              />
            ))}
          </View>
        ))}
      </ScrollView>

      {/* Photo preview modal */}
      <Modal visible={!!photoPreview} transparent animationType="fade" onRequestClose={() => setPhotoPreview(null)}>
        <TouchableOpacity style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', justifyContent: 'center', alignItems: 'center' }}
          onPress={() => setPhotoPreview(null)}>
          {photoPreview && (
            <Image source={{ uri: photoPreview }} style={{ width: Dimensions.get('window').width - 32, height: Dimensions.get('window').width - 32, borderRadius: 12 }}
              resizeMode="contain" />
          )}
        </TouchableOpacity>
      </Modal>
    </View>
  )
}
