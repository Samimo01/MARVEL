export type Notification = {
  id_notif: string
  title: string | null
  message: string
  sent_at: string | null
  entity_type: string | null
  entity_id: string | null
  event_type: string | null
  is_read: boolean
  created_at: string
  updated_at: string
}

export type NotificationPage = {
  items: Notification[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export type NotificationUnreadCount = {
  unread_count: number
}

export type NotificationReadAll = {
  updated_count: number
}