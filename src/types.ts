export type CalendarCategory = 'Work' | 'Personal' | 'Family'

export type CalendarEvent = {
  id: string
  date: string
  title: string
  time: string
  category: CalendarCategory
  details: string
}

export type CalendarNote = {
  id: string
  date: string
  title: string
  content: string
  category: CalendarCategory
  updatedAt: number
}

export type ContentTile = {
  id: string
  date: string
  title: string
  content: string
  color: string
}

export type CalendarFile = {
  id: string
  date: string
  name: string
  type: string
  size: number
  folderId: string
  storagePath: string
  createdAt: number
}

export type CalendarFolder = {
  id: string
  name: string
  createdAt: number
}

export type DateMark = {
  id: string
  date: string
  pinned: boolean
  favorite: boolean
}

export type UserCollection =
  | 'events'
  | 'notes'
  | 'tiles'
  | 'files'
  | 'folders'
  | 'dateMarks'
