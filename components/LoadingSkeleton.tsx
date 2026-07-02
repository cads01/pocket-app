import { View, Animated } from 'react-native'
import { useEffect, useRef } from 'react'

interface SkeletonProps {
  type: 'text' | 'card' | 'list'
}

export default function LoadingSkeleton({ type }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.3))

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity.current, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity.current, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ])
    )
    anim.start()
    return () => anim.stop()
  }, [])

  const style = { backgroundColor: '#1a1a1a', borderRadius: 8, opacity: opacity.current }

  if (type === 'text') return (
    <View style={{ gap: 8, padding: 16 }}>
      <Animated.View style={[style, { height: 14, width: '60%' }]} />
      <Animated.View style={[style, { height: 14, width: '80%' }]} />
      <Animated.View style={[style, { height: 14, width: '40%' }]} />
    </View>
  )

  if (type === 'card') return (
    <View style={{ padding: 16, gap: 12 }}>
      {[1,2,3].map(i => (
        <Animated.View key={i} style={[style, { height: 80, width: '100%' }]} />
      ))}
    </View>
  )

  return (
    <View style={{ padding: 16, gap: 8 }}>
      {[1,2,3,4,5].map(i => (
        <Animated.View key={i} style={[style, { height: 48, width: '100%' }]} />
      ))}
    </View>
  )
}
