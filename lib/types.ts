export type Profile = {
  id: string
  email: string | null
  name: string | null
  role: 'admin' | 'cleaner' | 'customer'
}

export type Cleaner = {
  id: string
  profile_id: string
  business: string | null
  hourly_rate: number
  verified: boolean
  active: boolean
  rating: number
  completed_jobs: number
}

export type Booking = {
  id: string
  cleaner_id: string
  customer_id: string
  status: string
  scheduled_date: string
  duration: number
  amount: number
  address: string | null
  escrow_status: string
  inspection_status: string
}

export type BookingTask = {
  id: string
  booking_id: string
  room: string
  task: string
  is_completed: boolean
}
