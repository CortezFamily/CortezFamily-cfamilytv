import { lazy, Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import type { User } from 'firebase/auth'
import { firebaseConfigured } from './firebaseConfig'
import type {
  CalendarCategory,
  CalendarEvent,
  CalendarFile,
  CalendarFolder,
  CalendarNote,
  ContentTile,
  DateMark,
  UserCollection,
} from './types'
import './App.css'

const RichTextEditor = lazy(() => import('./RichTextEditor'))
const loadFirebase = () => import('./firebase')

type AppPage = 'calendar' | 'notes' | 'files' | 'settings' | 'search'
type Notice = { message: string; tone: 'success' | 'error' }
type SearchResult = {
  id: string
  title: string
  summary: string
  date: string
  kind: 'Appointment' | 'Note' | 'File' | 'Tile'
}

const categories: CalendarCategory[] = ['Work', 'Personal', 'Family']
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const tileColors = [
  { name: 'Sage', value: '#dcebd4' },
  { name: 'Peach', value: '#f8e6d6' },
  { name: 'Lilac', value: '#e5e3f2' },
  { name: 'Butter', value: '#f3edcf' },
]
const defaultFolder: CalendarFolder = { id: 'general', name: 'General', createdAt: 0 }

function dateKey(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function dateFromKey(key: string) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

function getMonthDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1)
  const mondayOffset = (firstDay.getDay() + 6) % 7
  return Array.from({ length: 42 }, (_, index) => new Date(year, month, index - mondayOffset + 1))
}

function createSampleEvents(today: Date): CalendarEvent[] {
  const examples: Array<[number, string, string, CalendarCategory]> = [
    [-2, 'Weekly planning', '09:30', 'Work'],
    [0, 'Design review', '10:00', 'Work'],
    [0, 'Lunch with Maya', '12:30', 'Personal'],
    [1, 'Project check-in', '09:00', 'Work'],
    [2, 'School pickup', '15:30', 'Family'],
    [4, 'Team stand-up', '10:30', 'Work'],
    [7, 'Weekend market', '11:00', 'Personal'],
  ]

  return examples.map(([offset, title, time, category], index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset)
    return {
      id: `sample-${index}`,
      date: dateKey(date),
      title,
      time,
      category,
      details: '',
    }
  })
}

function formatEventTime(time: string) {
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatMonth(date: Date) {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

function formatLongDate(date: Date) {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function stripHtml(value: string) {
  return value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
}

function weekStartLabel(key: string) {
  const date = dateFromKey(key)
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function Icon({ name }: { name: 'left' | 'right' | 'plus' | 'calendar' | 'moon' | 'sun' }) {
  if (name === 'plus') {
    return (
      <svg aria-hidden="true" viewBox="0 0 20 20">
        <path d="M10 4v12M4 10h12" />
      </svg>
    )
  }

  if (name === 'calendar') {
    return (
      <svg aria-hidden="true" viewBox="0 0 20 20">
        <rect x="3" y="5" width="14" height="12" rx="2" />
        <path d="M6.5 3v4M13.5 3v4M3 9h14" />
      </svg>
    )
  }

  if (name === 'moon') {
    return (
      <svg aria-hidden="true" viewBox="0 0 20 20">
        <path d="M16.5 12.8A7 7 0 0 1 7.2 3.5a7.1 7.1 0 1 0 9.3 9.3Z" />
      </svg>
    )
  }

  if (name === 'sun') {
    return (
      <svg aria-hidden="true" viewBox="0 0 20 20">
        <circle cx="10" cy="10" r="3.3" />
        <path d="M10 2v1.5m0 13V18m8-8h-1.5m-13 0H2m13.7-5.7-1.1 1.1M5.4 14.6l-1.1 1.1m11.4 0-1.1-1.1M5.4 5.4 4.3 4.3" />
      </svg>
    )
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 20 20">
      <path d={name === 'left' ? 'm12 4-6 6 6 6' : 'm8 4 6 6-6 6'} />
    </svg>
  )
}

function App() {
  const [isDarkTheme, setIsDarkTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem('cfamilytv-theme')
    return savedTheme ? savedTheme === 'dark' : true
  })
  const [today] = useState(() => new Date())
  const [viewDate, setViewDate] = useState(() => new Date(today))
  const [selectedDate, setSelectedDate] = useState(() => new Date(today))
  const [events, setEvents] = useState<CalendarEvent[]>(() =>
    firebaseConfigured ? [] : createSampleEvents(today),
  )
  const [notes, setNotes] = useState<CalendarNote[]>([])
  const [tiles, setTiles] = useState<ContentTile[]>([])
  const [files, setFiles] = useState<CalendarFile[]>([])
  const [folders, setFolders] = useState<CalendarFolder[]>([defaultFolder])
  const [dateMarks, setDateMarks] = useState<DateMark[]>([])
  const [visibleCategories, setVisibleCategories] = useState<Set<CalendarCategory>>(
    () => new Set(categories),
  )
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(!firebaseConfigured)
  const [dataLoading, setDataLoading] = useState(false)
  const [page, setPage] = useState<AppPage>('calendar')
  const [searchQuery, setSearchQuery] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false)
  const [eventDraft, setEventDraft] = useState<CalendarEvent>({
    id: '',
    date: dateKey(today),
    title: '',
    time: '09:00',
    category: 'Work',
    details: '',
  })
  const [noteId, setNoteId] = useState('')
  const [noteTitle, setNoteTitle] = useState('')
  const [noteContent, setNoteContent] = useState('<p></p>')
  const [noteDate, setNoteDate] = useState(dateKey(today))
  const [noteCategory, setNoteCategory] = useState<CalendarCategory>('Personal')
  const [tileDraft, setTileDraft] = useState<ContentTile | null>(null)
  const [selectedFolder, setSelectedFolder] = useState('all')
  const [fileDate, setFileDate] = useState(dateKey(today))
  const [newFolderName, setNewFolderName] = useState('')
  const [preview, setPreview] = useState<{ file: CalendarFile; url: string } | null>(null)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [authName, setAuthName] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [profileName, setProfileName] = useState('')
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    window.localStorage.setItem('cfamilytv-theme', isDarkTheme ? 'dark' : 'light')
    document.documentElement.style.colorScheme = isDarkTheme ? 'dark' : 'light'
    document.documentElement.style.background = isDarkTheme ? '#141a16' : '#f5f6f1'
    document.body.style.background = isDarkTheme ? '#141a16' : '#f5f6f1'
  }, [isDarkTheme])

  const todayKey = dateKey(today)
  const selectedKey = dateKey(selectedDate)
  const monthDays = getMonthDays(viewDate.getFullYear(), viewDate.getMonth())
  const visibleEvents = events.filter((event) => visibleCategories.has(event.category))
  const monthPrefix = `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2, '0')}`
  const visibleMonthEvents = visibleEvents.filter((event) => event.date.startsWith(monthPrefix))
  const selectedDayEvents = visibleEvents
    .filter((event) => event.date === selectedKey)
    .sort((a, b) => a.time.localeCompare(b.time))
  const selectedDayTiles = tiles.filter((tile) => tile.date === selectedKey)
  const upcomingEvents = visibleEvents
    .filter((event) => event.date > selectedKey && event.date >= todayKey)
    .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
    .slice(0, 3)
  const activeDateMark = dateMarks.find((mark) => mark.date === selectedKey)
  const storageUsed = files.reduce((total, file) => total + file.size, 0)

  const searchResults: SearchResult[] = searchQuery.trim()
    ? [
        ...events
          .filter((event) => `${event.title} ${event.details} ${event.category}`.toLowerCase().includes(searchQuery.trim().toLowerCase()))
          .map((event) => ({
            id: event.id,
            title: event.title,
            summary: `${formatLongDate(dateFromKey(event.date))} · ${formatEventTime(event.time)}`,
            date: event.date,
            kind: 'Appointment' as const,
          })),
        ...notes
          .filter((note) => `${note.title} ${stripHtml(note.content)}`.toLowerCase().includes(searchQuery.trim().toLowerCase()))
          .map((note) => ({
            id: note.id,
            title: note.title,
            summary: `Note · ${formatLongDate(dateFromKey(note.date))}`,
            date: note.date,
            kind: 'Note' as const,
          })),
        ...files
          .filter((file) => {
            const folderName = folders.find((folder) => folder.id === file.folderId)?.name ?? ''
            return `${file.name} ${folderName}`.toLowerCase().includes(searchQuery.trim().toLowerCase())
          })
          .map((file) => ({
            id: file.id,
            title: file.name,
            summary: `File · ${formatLongDate(dateFromKey(file.date))}`,
            date: file.date,
            kind: 'File' as const,
          })),
        ...tiles
          .filter((tile) => `${tile.title} ${tile.content}`.toLowerCase().includes(searchQuery.trim().toLowerCase()))
          .map((tile) => ({
            id: tile.id,
            title: tile.title,
            summary: `Day tile · ${formatLongDate(dateFromKey(tile.date))}`,
            date: tile.date,
            kind: 'Tile' as const,
          })),
      ]
    : []

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined
    if (!firebaseConfigured) return
    void loadFirebase()
      .then(({ observeFirebaseAuth }) => {
        if (!active) return
        unsubscribe = observeFirebaseAuth(
          (nextUser) => {
            setUser(nextUser)
            setProfileName(nextUser?.displayName ?? '')
            setAuthReady(true)
            setDataLoading(Boolean(nextUser))
            if (!nextUser) {
              setEvents([])
              setNotes([])
              setTiles([])
              setFiles([])
              setFolders([defaultFolder])
              setDateMarks([])
              setDataLoading(false)
            }
          },
          (error) => {
            setNotice({ message: error.message, tone: 'error' })
            setAuthReady(true)
          },
        )
      })
      .catch((error: unknown) => {
        if (active) {
          setNotice({
            message: error instanceof Error ? error.message : 'Firebase could not be initialized.',
            tone: 'error',
          })
          setAuthReady(true)
        }
      })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [today])

  useEffect(() => {
    if (!user) return
    let active = true
    let remainingCollections = 6
    const loadedCollections = new Set<UserCollection>()
    const subscriptions: Array<() => void> = []
    const handleError = (error: Error) => {
      setNotice({ message: error.message, tone: 'error' })
      setDataLoading(false)
    }
    const handleFirstSnapshot = (collectionName: UserCollection) => {
      if (loadedCollections.has(collectionName)) return
      loadedCollections.add(collectionName)
      remainingCollections -= 1
      if (remainingCollections === 0) setDataLoading(false)
    }
    void loadFirebase()
      .then(({ observeUserDocuments }) => {
        if (!active) return
        subscriptions.push(
          observeUserDocuments<CalendarEvent>(user.uid, 'events', (items) => {
            setEvents(items)
            handleFirstSnapshot('events')
          }, handleError),
          observeUserDocuments<CalendarNote>(user.uid, 'notes', (items) => {
            setNotes(items)
            handleFirstSnapshot('notes')
          }, handleError),
          observeUserDocuments<ContentTile>(user.uid, 'tiles', (items) => {
            setTiles(items)
            handleFirstSnapshot('tiles')
          }, handleError),
          observeUserDocuments<CalendarFile>(user.uid, 'files', (items) => {
            setFiles(items)
            handleFirstSnapshot('files')
          }, handleError),
          observeUserDocuments<CalendarFolder>(user.uid, 'folders', (items) => {
            setFolders([defaultFolder, ...items.filter((folder) => folder.id !== defaultFolder.id)])
            handleFirstSnapshot('folders')
          }, handleError),
          observeUserDocuments<DateMark>(user.uid, 'dateMarks', (items) => {
            setDateMarks(items)
            handleFirstSnapshot('dateMarks')
          }, handleError),
        )
      })
      .catch((error: unknown) => {
        if (active) {
          showActionError(error)
          setDataLoading(false)
        }
      })
    return () => {
      active = false
      subscriptions.forEach((unsubscribe) => unsubscribe())
    }
  }, [user, today])

  function showActionError(error: unknown) {
    setNotice({
      message: error instanceof Error ? error.message : 'Something went wrong. Please try again.',
      tone: 'error',
    })
  }

  async function runAction(action: () => Promise<void>, successMessage: string) {
    try {
      await action()
      setNotice({
        message: user ? successMessage : 'Saved for this session. Sign in to sync across devices.',
        tone: 'success',
      })
    } catch (error) {
      showActionError(error)
    }
  }

  async function persistDocument<T extends object>(
    collectionName: UserCollection,
    id: string,
    value: T,
  ) {
    if (user) {
      const { saveUserDocument } = await loadFirebase()
      await saveUserDocument(user.uid, collectionName, id, value)
    }
  }

  function changeMonth(offset: number) {
    const nextMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1)
    setViewDate(nextMonth)
    setSelectedDate(nextMonth)
  }

  function goToToday() {
    setViewDate(today)
    setSelectedDate(today)
  }

  function selectDate(date: Date) {
    setSelectedDate(date)
    if (date.getMonth() !== viewDate.getMonth() || date.getFullYear() !== viewDate.getFullYear()) {
      setViewDate(new Date(date.getFullYear(), date.getMonth(), 1))
    }
  }

  function toggleCategory(category: CalendarCategory) {
    setVisibleCategories((current) => {
      const next = new Set(current)
      if (next.has(category)) next.delete(category)
      else next.add(category)
      return next
    })
  }

  function openEventDialog(date = selectedDate, event?: CalendarEvent) {
    setEventDraft(event ?? {
      id: '',
      date: dateKey(date),
      title: '',
      time: '09:00',
      category: 'Work',
      details: '',
    })
    setIsEventDialogOpen(true)
  }

  async function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await runAction(async () => {
      const [year, month, day] = eventDraft.date.split('-').map(Number)
      const savedEvent = { ...eventDraft, id: eventDraft.id || crypto.randomUUID(), title: eventDraft.title.trim() }
      await persistDocument('events', savedEvent.id, savedEvent)
      setEvents((current) => [
        ...current.filter((item) => item.id !== savedEvent.id),
        savedEvent,
      ])
      setVisibleCategories((current) => new Set(current).add(savedEvent.category))
      const date = new Date(year, month - 1, day)
      setSelectedDate(date)
      setViewDate(new Date(year, month - 1, 1))
      setIsEventDialogOpen(false)
    }, eventDraft.id ? 'Appointment updated.' : 'Appointment created.')
  }

  async function deleteEvent(event: CalendarEvent) {
    await runAction(async () => {
      if (user) {
        const { removeUserDocument } = await loadFirebase()
        await removeUserDocument(user.uid, 'events', event.id)
      }
      setEvents((current) => current.filter((item) => item.id !== event.id))
    }, 'Appointment deleted.')
  }

  async function toggleDateMark(kind: 'pinned' | 'favorite') {
    const currentMark = dateMarks.find((mark) => mark.date === selectedKey)
    const nextMark: DateMark = {
      id: selectedKey,
      date: selectedKey,
      pinned: currentMark?.pinned ?? false,
      favorite: currentMark?.favorite ?? false,
    }
    nextMark[kind] = !nextMark[kind]
    await runAction(async () => {
      await persistDocument('dateMarks', nextMark.id, nextMark)
      setDateMarks((current) => [
        ...current.filter((mark) => mark.date !== selectedKey),
        nextMark,
      ])
    }, nextMark[kind] ? 'Day saved.' : 'Day updated.')
  }

  function startNewNote() {
    setNoteId('')
    setNoteTitle('')
    setNoteContent('<p></p>')
    setNoteDate(selectedKey)
    setNoteCategory('Personal')
  }

  function selectNote(note: CalendarNote) {
    setNoteId(note.id)
    setNoteTitle(note.title)
    setNoteContent(note.content)
    setNoteDate(note.date)
    setNoteCategory(note.category)
  }

  async function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await runAction(async () => {
      const note: CalendarNote = {
        id: noteId || crypto.randomUUID(),
        date: noteDate,
        title: noteTitle.trim(),
        content: noteContent,
        category: noteCategory,
        updatedAt: Date.now(),
      }
      await persistDocument('notes', note.id, note)
      setNotes((current) => [note, ...current.filter((item) => item.id !== note.id)])
      setNoteId(note.id)
    }, 'Note saved.')
  }

  async function deleteNote() {
    if (!noteId) return
    await runAction(async () => {
      if (user) {
        const { removeUserDocument } = await loadFirebase()
        await removeUserDocument(user.uid, 'notes', noteId)
      }
      setNotes((current) => current.filter((note) => note.id !== noteId))
      startNewNote()
    }, 'Note deleted.')
  }

  function openTileDialog(tile?: ContentTile) {
    setTileDraft(tile ?? {
      id: '',
      date: selectedKey,
      title: '',
      content: '',
      color: tileColors[0].value,
    })
  }

  async function saveTile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!tileDraft) return
    await runAction(async () => {
      const tile = { ...tileDraft, id: tileDraft.id || crypto.randomUUID(), title: tileDraft.title.trim() }
      await persistDocument('tiles', tile.id, tile)
      setTiles((current) => [tile, ...current.filter((item) => item.id !== tile.id)])
      setTileDraft(null)
    }, 'Day tile saved.')
  }

  async function deleteTile(tile: ContentTile) {
    await runAction(async () => {
      if (user) {
        const { removeUserDocument } = await loadFirebase()
        await removeUserDocument(user.uid, 'tiles', tile.id)
      }
      setTiles((current) => current.filter((item) => item.id !== tile.id))
    }, 'Day tile deleted.')
  }

  async function addFile(file: File) {
    if (!user) {
      setNotice({ message: 'Sign in to upload files to your private storage.', tone: 'error' })
      return
    }
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      setNotice({ message: 'Choose an image or PDF file.', tone: 'error' })
      return
    }
    if (file.size >= 20 * 1024 * 1024) {
      setNotice({ message: 'Files must be smaller than 20 MB.', tone: 'error' })
      return
    }
    await runAction(async () => {
      const id = crypto.randomUUID()
      const { removeUserFile, saveUserDocument, uploadUserFile } = await loadFirebase()
      const storagePath = await uploadUserFile(user.uid, id, file)
      const record: CalendarFile = {
        id,
        date: fileDate,
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
        folderId: selectedFolder === 'all' ? defaultFolder.id : selectedFolder,
        storagePath,
        createdAt: Date.now(),
      }
      try {
        await saveUserDocument(user.uid, 'files', record.id, record)
      } catch (error) {
        await removeUserFile(storagePath)
        throw error
      }
      setFiles((current) => [record, ...current])
    }, 'File uploaded.')
  }

  async function createFolder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await runAction(async () => {
      const folder: CalendarFolder = {
        id: crypto.randomUUID(),
        name: newFolderName.trim(),
        createdAt: Date.now(),
      }
      await persistDocument('folders', folder.id, folder)
      setFolders((current) => [...current, folder])
      setNewFolderName('')
    }, 'Folder created.')
  }

  async function openFilePreview(file: CalendarFile) {
    await runAction(async () => {
      const { getUserFileUrl } = await loadFirebase()
      const url = await getUserFileUrl(file.storagePath)
      setPreview({ file, url })
    }, 'File preview opened.')
  }

  async function shareFile(file: CalendarFile) {
    let usedFallback = false
    await runAction(async () => {
      const { getUserFileUrl } = await loadFirebase()
      const url = await getUserFileUrl(file.storagePath)
      if (navigator.share && navigator.canShare) {
        const response = await fetch(url)
        if (!response.ok) throw new Error(`Could not download file for sharing (${response.status}).`)
        const blob = await response.blob()
        const shareableFile = new File([blob], file.name, { type: file.type })
        if (navigator.canShare({ files: [shareableFile] })) {
          await navigator.share({ files: [shareableFile], title: file.name })
          return
        }
      }
      window.open(url, '_blank', 'noopener,noreferrer')
      usedFallback = true
    }, 'File shared.')
    if (usedFallback) {
      setNotice({ message: 'This browser cannot share files directly. The file opened in a new tab.', tone: 'success' })
    }
  }

  async function deleteFile(file: CalendarFile) {
    await runAction(async () => {
      const { removeUserDocument, removeUserFile } = await loadFirebase()
      await removeUserFile(file.storagePath)
      if (user) await removeUserDocument(user.uid, 'files', file.id)
      setFiles((current) => current.filter((item) => item.id !== file.id))
      setPreview((current) => current?.file.id === file.id ? null : current)
    }, 'File deleted.')
  }

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await runAction(async () => {
      const { loginWithEmail, registerWithEmail, updateUserName } = await loadFirebase()
      if (authMode === 'signup') {
        const credential = await registerWithEmail(authEmail, authPassword)
        if (authName.trim()) await updateUserName(credential.user, authName.trim())
      } else {
        await loginWithEmail(authEmail, authPassword)
      }
      setAuthPassword('')
    }, authMode === 'signup' ? 'Account created.' : 'Signed in.')
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user) return
    await runAction(async () => {
      const { updateUserName } = await loadFirebase()
      await updateUserName(user, profileName.trim())
    }, 'Profile updated.')
  }

  async function signOutUser() {
    await runAction(async () => {
      const { logout } = await loadFirebase()
      await logout()
      setPage('calendar')
    }, 'Signed out.')
  }

  function selectSearchResult(result: SearchResult) {
    setSelectedDate(dateFromKey(result.date))
    setViewDate(new Date(dateFromKey(result.date).getFullYear(), dateFromKey(result.date).getMonth(), 1))
    if (result.kind === 'Note') {
      const note = notes.find((item) => item.id === result.id)
      if (note) selectNote(note)
      setPage('notes')
    } else if (result.kind === 'File') {
      const file = files.find((item) => item.id === result.id)
      if (file) {
        setSelectedFolder(file.folderId)
        void openFilePreview(file)
      }
      setPage('files')
    } else {
      setPage('calendar')
    }
  }

  const currentUserName = profileName || user?.email?.split('@')[0] || 'Your account'
  const visibleFiles = files.filter((file) => selectedFolder === 'all' || file.folderId === selectedFolder)
  const syncLabel = !authReady
    ? 'Checking account…'
    : user
      ? dataLoading ? 'Syncing…' : 'Synced'
      : firebaseConfigured ? 'Sign in to sync' : 'Local demo'

  return (
    <div className={isDarkTheme ? 'app-shell dark-theme' : 'app-shell'}>
      <header className="topbar">
        <a className="brand" href="#" aria-label="Daymark Calendar home" onClick={(event) => {
          event.preventDefault()
          setPage('calendar')
        }}>
          <span className="brand-mark"><Icon name="calendar" /></span>
          <span>daymark<span className="brand-period">.</span></span>
        </a>
        <div className="topbar-divider" />
        <span className="topbar-label">Your space, in good order</span>
        <nav aria-label="Main navigation" className="topbar-nav">
          {(['calendar', 'notes', 'files', 'settings'] as const).map((item) => (
            <button
              aria-current={page === item ? 'page' : undefined}
              className={page === item ? 'topbar-nav-button active' : 'topbar-nav-button'}
              key={item}
              onClick={() => setPage(item)}
              type="button"
            >
              {item === 'calendar' ? 'Calendar' : item[0].toUpperCase() + item.slice(1)}
            </button>
          ))}
        </nav>
        <label className="global-search">
          <span aria-hidden="true">⌕</span>
          <input
            aria-label="Search appointments, notes, tiles, and files"
            onChange={(event) => {
              setSearchQuery(event.target.value)
              setPage(event.target.value.trim() ? 'search' : 'calendar')
            }}
            placeholder="Search everything"
            type="search"
            value={searchQuery}
          />
          {searchQuery && (
            <button
              aria-label="Clear search"
              onClick={() => {
                setSearchQuery('')
                setPage('calendar')
              }}
              type="button"
            >
              ×
            </button>
          )}
        </label>
        <span className="sync-status" title={user?.email ?? (firebaseConfigured ? 'Firebase is ready' : 'Firebase is not configured')}>
          <i className={user ? 'online' : ''} />
          {syncLabel}
        </span>
        <button
          aria-label={`Switch to ${isDarkTheme ? 'light' : 'dark'} theme`}
          aria-pressed={isDarkTheme}
          className="theme-toggle"
          onClick={() => setIsDarkTheme((current) => !current)}
          title={`Switch to ${isDarkTheme ? 'light' : 'dark'} theme`}
          type="button"
        >
          <Icon name={isDarkTheme ? 'sun' : 'moon'} />
        </button>
        <button
          className="avatar"
          onClick={() => setPage('settings')}
          type="button"
          aria-label={`Open settings for ${currentUserName}`}
        >
          {currentUserName.slice(0, 1).toUpperCase()}
        </button>
      </header>

      <div className={page === 'calendar' ? 'workspace' : 'workspace feature-workspace'}>
        {page === 'calendar' && (
          <>
            <aside className="sidebar">
              <button className="sidebar-today" onClick={goToToday} type="button">
                <span className="today-icon"><Icon name="calendar" /></span>
                <span>Today</span>
                <span className="today-shortcut">T</span>
              </button>

              <section className="mini-calendar" aria-label="Mini calendar">
                <div className="mini-calendar-heading">
                  <h2>{formatMonth(viewDate)}</h2>
                  <div className="mini-month-controls">
                    <button aria-label="Previous month" onClick={() => changeMonth(-1)} type="button"><Icon name="left" /></button>
                    <button aria-label="Next month" onClick={() => changeMonth(1)} type="button"><Icon name="right" /></button>
                  </div>
                </div>
                <div className="mini-weekdays" aria-hidden="true">
                  {weekdays.map((day) => <span key={day}>{day.slice(0, 1)}</span>)}
                </div>
                <div className="mini-days">
                  {monthDays.map((date) => {
                    const key = dateKey(date)
                    const mark = dateMarks.find((item) => item.date === key)
                    return (
                      <button
                        aria-label={`${date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}${mark?.pinned ? ', pinned' : ''}${mark?.favorite ? ', favorite' : ''}`}
                        aria-pressed={key === selectedKey}
                        className={[
                          'mini-day',
                          date.getMonth() !== viewDate.getMonth() && 'outside-month',
                          key === selectedKey && 'selected',
                          key === todayKey && 'is-today',
                          mark?.pinned && 'pinned',
                          mark?.favorite && 'favorite',
                        ].filter(Boolean).join(' ')}
                        key={key}
                        onClick={() => selectDate(date)}
                        type="button"
                      >
                        {date.getDate()}
                      </button>
                    )
                  })}
                </div>
              </section>

              <div className="sidebar-section-heading">
                <h2>My calendars</h2>
                <span className="calendar-count">{visibleCategories.size}</span>
              </div>
              <div className="calendar-filters">
                {categories.map((category) => (
                  <button
                    aria-pressed={visibleCategories.has(category)}
                    className="calendar-filter"
                    key={category}
                    onClick={() => toggleCategory(category)}
                    type="button"
                  >
                    <span className={`filter-checkbox ${visibleCategories.has(category) ? 'checked' : ''} ${category.toLowerCase()}`}>
                      {visibleCategories.has(category) && '✓'}
                    </span>
                    <span>{category}</span>
                  </button>
                ))}
              </div>

              <div className="sidebar-note">
                <span className="note-spark">✳</span>
                <p>A little space for what matters.</p>
              </div>
            </aside>

            <main className="calendar-main">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">MAKE ROOM FOR WHAT MATTERS</p>
                  <h1>{formatMonth(viewDate)}</h1>
                  <p className="page-subtitle">A clear view of the days ahead.</p>
                </div>
                <div className="page-actions">
                  <button className="today-button" onClick={goToToday} type="button">Today</button>
                  <div className="month-controls">
                    <button aria-label="Previous month" onClick={() => changeMonth(-1)} type="button"><Icon name="left" /></button>
                    <button aria-label="Next month" onClick={() => changeMonth(1)} type="button"><Icon name="right" /></button>
                  </div>
                  <button className="add-event-button" onClick={() => openEventDialog()} type="button">
                    <Icon name="plus" /><span>New event</span>
                  </button>
                </div>
              </div>

              <section className="month-card" aria-label={`${formatMonth(viewDate)} calendar`}>
                <div className="weekdays">
                  {weekdays.map((day) => <div className="weekday" key={day}>{day}</div>)}
                </div>
                <div className="month-grid">
                  {monthDays.map((date) => {
                    const key = dateKey(date)
                    const dayEvents = visibleEvents.filter((event) => event.date === key)
                    const mark = dateMarks.find((item) => item.date === key)
                    const isCurrentMonth = date.getMonth() === viewDate.getMonth()
                    return (
                      <button
                        aria-label={`${date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}${dayEvents.length ? `, ${dayEvents.length} appointments` : ''}${mark?.pinned ? ', pinned' : ''}${mark?.favorite ? ', favorite' : ''}`}
                        aria-pressed={key === selectedKey}
                        className={[
                          'day-cell',
                          !isCurrentMonth && 'outside-month',
                          key === todayKey && 'is-today',
                          key === selectedKey && 'selected',
                          mark?.pinned && 'pinned',
                          mark?.favorite && 'favorite',
                        ].filter(Boolean).join(' ')}
                        key={key}
                        onClick={() => selectDate(date)}
                        type="button"
                      >
                        <span className="day-number">{date.getDate()}</span>
                        <span className="day-markers" aria-hidden="true">
                          {mark?.pinned && <span className="pin-marker">◆</span>}
                          {mark?.favorite && <span className="favorite-marker">♥</span>}
                        </span>
                        <span className="day-events">
                          {dayEvents.slice(0, 2).map((event) => (
                            <span className={`event-pill ${event.category.toLowerCase()}`} key={event.id}>
                              <i /><span>{event.title}</span>
                            </span>
                          ))}
                          {dayEvents.length > 2 && <span className="more-events">+{dayEvents.length - 2} more</span>}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </section>
              <div className="calendar-footnote">
                <span><i className="today-indicator" /> Today</span>
                <span>{visibleMonthEvents.length} {visibleMonthEvents.length === 1 ? 'appointment' : 'appointments'} · {notes.length} notes · {files.length} files</span>
              </div>
            </main>

            <aside className="agenda-sidebar">
              <section className="agenda-card">
                <div className="agenda-heading">
                  <div>
                    <p className="eyebrow">YOUR DAY</p>
                    <h2>{formatLongDate(selectedDate)}</h2>
                  </div>
                  <span className="agenda-day-number">{selectedDate.getDate()}</span>
                </div>
                <div className="day-mark-actions">
                  <button
                    aria-pressed={activeDateMark?.pinned ?? false}
                    className={activeDateMark?.pinned ? 'day-mark-button active' : 'day-mark-button'}
                    onClick={() => void toggleDateMark('pinned')}
                    type="button"
                  >
                    <span>◆</span> {activeDateMark?.pinned ? 'Pinned' : 'Pin day'}
                  </button>
                  <button
                    aria-pressed={activeDateMark?.favorite ?? false}
                    className={activeDateMark?.favorite ? 'day-mark-button favorite active' : 'day-mark-button favorite'}
                    onClick={() => void toggleDateMark('favorite')}
                    type="button"
                  >
                    <span>♥</span> {activeDateMark?.favorite ? 'Favorite' : 'Favorite day'}
                  </button>
                </div>
                <button className="agenda-add" onClick={() => openEventDialog(selectedDate)} type="button">
                  <Icon name="plus" /><span>Add appointment</span>
                </button>
                {selectedDayEvents.length > 0 ? (
                  <div className="day-event-list">
                    {selectedDayEvents.map((event) => (
                      <article className={`agenda-event ${event.category.toLowerCase()}`} key={event.id}>
                        <span className="event-time">{formatEventTime(event.time)}</span>
                        <h3>{event.title}</h3>
                        <span className="event-category">{event.category}</span>
                        {event.details && <p className="appointment-details">{event.details}</p>}
                        <div className="item-actions">
                          <button aria-label={`Edit ${event.title}`} onClick={() => openEventDialog(selectedDate, event)} type="button">Edit</button>
                          <button aria-label={`Delete ${event.title}`} onClick={() => void deleteEvent(event)} type="button">Delete</button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="empty-day">
                    <span className="empty-day-icon"><Icon name="calendar" /></span>
                    <h3>A little breathing room.</h3>
                    <p>No appointments planned for this day. Keep it open or add something you’re looking forward to.</p>
                    <button onClick={() => openEventDialog(selectedDate)} type="button">Add an appointment <span>→</span></button>
                  </div>
                )}
              </section>

              <section className="day-tiles">
                <div className="day-tiles-heading">
                  <h2>Day tiles</h2>
                  <button aria-label="Add a day tile" onClick={() => openTileDialog()} type="button"><Icon name="plus" /></button>
                </div>
                {selectedDayTiles.length ? selectedDayTiles.map((tile) => (
                  <article className="content-tile" key={tile.id} style={{ '--tile-color': tile.color } as React.CSSProperties}>
                    <button className="tile-edit" onClick={() => openTileDialog(tile)} type="button" aria-label={`Edit ${tile.title}`}>✎</button>
                    <h3>{tile.title}</h3>
                    <p>{tile.content}</p>
                    <button className="tile-delete" onClick={() => void deleteTile(tile)} type="button">Remove</button>
                  </article>
                )) : <p className="no-tiles">Pin a thought, link, or reminder to this day.</p>}
              </section>

              <section className="upcoming-card">
                <div className="upcoming-heading">
                  <h2>Coming up</h2><span className="upcoming-spark">✳</span>
                </div>
                {upcomingEvents.length > 0 ? (
                  <div className="upcoming-list">
                    {upcomingEvents.map((event) => {
                      const date = dateFromKey(event.date)
                      return (
                        <button className="upcoming-event" key={event.id} onClick={() => selectDate(date)} type="button">
                          <span className={`upcoming-date ${event.category.toLowerCase()}`}>
                            <span>{date.toLocaleDateString('en-US', { month: 'short' })}</span>
                            <strong>{date.getDate()}</strong>
                          </span>
                          <span className="upcoming-info">
                            <strong>{event.title}</strong>
                            <span>{formatEventTime(event.time)} <i>·</i> {event.category}</span>
                          </span>
                          <span className="upcoming-arrow">→</span>
                        </button>
                      )
                    })}
                  </div>
                ) : <p className="no-upcoming">Nothing else scheduled just yet.</p>}
              </section>
            </aside>
          </>
        )}

        {page === 'notes' && (
          <main className="feature-main notes-page">
            <div className="feature-heading">
              <div><p className="eyebrow">THOUGHTS, KEPT CLOSE</p><h1>Notes</h1><p>Rich notes, connected to the days they belong to.</p></div>
              <button className="add-event-button" onClick={startNewNote} type="button"><Icon name="plus" /> New note</button>
            </div>
            <div className="notes-layout">
              <section className="notes-list-card">
                <h2>Your notes <span>{notes.length}</span></h2>
                {notes.length ? notes.map((note) => (
                  <button
                    aria-current={noteId === note.id ? 'true' : undefined}
                    className={noteId === note.id ? 'note-list-item active' : 'note-list-item'}
                    key={note.id}
                    onClick={() => selectNote(note)}
                    type="button"
                  >
                    <strong>{note.title}</strong>
                    <span>{formatLongDate(dateFromKey(note.date))} · {note.category}</span>
                    <small>{stripHtml(note.content) || 'No note text yet'}</small>
                  </button>
                )) : <p className="empty-feature">Your notes will appear here. Start with one idea.</p>}
              </section>
              <form className="note-editor-card" onSubmit={(event) => void saveNote(event)}>
                <div className="note-editor-heading">
                  <div><p className="eyebrow">{noteId ? 'EDIT YOUR NOTE' : 'A FRESH PAGE'}</p><h2>{noteId ? 'Edit note' : 'New note'}</h2></div>
                  {noteId && <button className="plain-danger" onClick={() => void deleteNote()} type="button">Delete note</button>}
                </div>
                <label className="form-field"><span>Title</span><input onChange={(event) => setNoteTitle(event.target.value)} placeholder="Give this note a name" required value={noteTitle} /></label>
                <div className="form-row">
                  <label className="form-field"><span>Date</span><input onChange={(event) => setNoteDate(event.target.value)} required type="date" value={noteDate} /></label>
                  <label className="form-field"><span>Category</span><select onChange={(event) => setNoteCategory(event.target.value as CalendarCategory)} value={noteCategory}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
                </div>
                <label className="form-field"><span>Note</span></label>
                <Suspense fallback={<div className="rich-editor-loading">Opening editor…</div>}>
                  <RichTextEditor key={noteId || 'new-note'} onChange={setNoteContent} value={noteContent} />
                </Suspense>
                <div className="note-editor-footer"><span>Saved to {formatLongDate(dateFromKey(noteDate))}</span><button className="save-event-button" type="submit">Save note</button></div>
              </form>
            </div>
          </main>
        )}

        {page === 'files' && (
          <main className="feature-main files-page">
            <div className="feature-heading">
              <div><p className="eyebrow">THE RIGHT THING, RIGHT WHERE YOU NEED IT</p><h1>Files</h1><p>Keep scans and documents close to the days they belong to.</p></div>
              <button className="add-event-button" disabled={!user} onClick={() => fileInputRef.current?.click()} type="button"><Icon name="plus" /> Scan or upload</button>
              <input
                accept="image/*,application/pdf"
                capture="environment"
                className="visually-hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void addFile(file)
                  event.currentTarget.value = ''
                }}
                ref={fileInputRef}
                type="file"
              />
            </div>
            {!user && <p className="setup-notice">Sign in with Firebase to upload and securely store files. On supported phones, “Scan or upload” opens the camera or file picker.</p>}
            <div className="file-toolbar">
              <div className="folder-tabs">
                <button className={selectedFolder === 'all' ? 'folder-tab active' : 'folder-tab'} onClick={() => setSelectedFolder('all')} type="button">All files</button>
                {folders.map((folder) => (
                  <button className={selectedFolder === folder.id ? 'folder-tab active' : 'folder-tab'} key={folder.id} onClick={() => setSelectedFolder(folder.id)} type="button">{folder.name}</button>
                ))}
              </div>
              <form className="new-folder-form" onSubmit={(event) => void createFolder(event)}>
                <input aria-label="New folder name" onChange={(event) => setNewFolderName(event.target.value)} placeholder="New folder name" required value={newFolderName} />
                <button type="submit">Add folder</button>
              </form>
            </div>
            <div className="file-date-picker">
              <label className="form-field"><span>Link uploads to a date</span><input onChange={(event) => setFileDate(event.target.value)} type="date" value={fileDate} /></label>
              <span>Week of {weekStartLabel(fileDate)}</span>
            </div>
            {visibleFiles.length ? (
              <div className="file-grid">
                {visibleFiles.map((file) => (
                  <article className="file-card" key={file.id}>
                    <button className="file-preview-button" onClick={() => void openFilePreview(file)} type="button" aria-label={`Preview ${file.name}`}>
                      {file.type.startsWith('image/') ? <span className="file-image-icon">▧</span> : <span className="file-document-icon">PDF</span>}
                    </button>
                    <div className="file-card-info">
                      <strong title={file.name}>{file.name}</strong>
                      <span>{formatBytes(file.size)} · {formatLongDate(dateFromKey(file.date))}</span>
                      <span>Week of {weekStartLabel(file.date)} · {folders.find((folder) => folder.id === file.folderId)?.name ?? 'General'}</span>
                    </div>
                    <div className="file-card-actions">
                      <button onClick={() => void openFilePreview(file)} type="button">Preview</button>
                      <button onClick={() => void shareFile(file)} type="button">Share</button>
                      <button onClick={() => void deleteFile(file)} type="button">Delete</button>
                    </div>
                  </article>
                ))}
              </div>
            ) : <div className="empty-files"><span>⌑</span><h2>No files in this folder yet</h2><p>Upload a photo or PDF and link it to a day.</p></div>}
            <div className="storage-summary"><span>Storage used</span><strong>{formatBytes(storageUsed)}</strong><span>Firebase Storage free tier limits apply.</span></div>
          </main>
        )}

        {page === 'settings' && (
          <main className="feature-main settings-page">
            <div className="feature-heading"><div><p className="eyebrow">MAKE DAYMARK YOURS</p><h1>Settings</h1><p>Profile, theme, account, and storage.</p></div></div>
            <section className="settings-card">
              <div className="settings-card-heading"><div><h2>Appearance</h2><p>Choose the look that feels right.</p></div></div>
              <div className="settings-row">
                <div><strong>Dark theme</strong><span>Use a softer, darker palette.</span></div>
                <button aria-pressed={isDarkTheme} className={isDarkTheme ? 'theme-switch enabled' : 'theme-switch'} onClick={() => setIsDarkTheme((current) => !current)} type="button"><i /></button>
              </div>
            </section>
            <section className="settings-card">
              <div className="settings-card-heading"><div><h2>Account & sync</h2><p>{user ? `Signed in as ${user.email}` : 'Sign in to sync your calendar across devices.'}</p></div><span className={user ? 'account-status connected' : 'account-status'}>{user ? 'Connected' : firebaseConfigured ? 'Not signed in' : 'Setup needed'}</span></div>
              {!firebaseConfigured ? (
                <div className="firebase-setup">
                  <strong>Connect your Firebase web app</strong>
                  <p>Copy <code>.env.example</code> to <code>.env.local</code>, fill in the web app settings from Firebase Console, enable Email/Password under Authentication, and publish the included Firestore and Storage rules.</p>
                  <p>Required values: API key, auth domain, project ID, storage bucket, messaging sender ID, and app ID.</p>
                </div>
              ) : user ? (
                <>
                  <form className="profile-form" onSubmit={(event) => void saveProfile(event)}>
                    <label className="form-field"><span>Display name</span><input onChange={(event) => setProfileName(event.target.value)} required value={profileName} /></label>
                    <button className="save-event-button" type="submit">Save profile</button>
                  </form>
                  <div className="settings-row"><div><strong>Cloud sync</strong><span>{dataLoading ? 'Loading your data…' : 'Your data is synced to your private Firebase account.'}</span></div><span className="account-status connected">{syncLabel}</span></div>
                  <div className="settings-row"><div><strong>Storage</strong><span>{files.length} files · {formatBytes(storageUsed)} used</span></div><button className="text-action" onClick={() => setPage('files')} type="button">Manage files</button></div>
                  <button className="sign-out-button" onClick={() => void signOutUser()} type="button">Sign out</button>
                </>
              ) : (
                <div className="auth-panel">
                  <div className="auth-tabs">
                    <button className={authMode === 'login' ? 'active' : ''} onClick={() => setAuthMode('login')} type="button">Sign in</button>
                    <button className={authMode === 'signup' ? 'active' : ''} onClick={() => setAuthMode('signup')} type="button">Create account</button>
                  </div>
                  <form onSubmit={(event) => void submitAuth(event)}>
                    {authMode === 'signup' && <label className="form-field"><span>Name</span><input autoComplete="name" onChange={(event) => setAuthName(event.target.value)} required value={authName} /></label>}
                    <label className="form-field"><span>Email</span><input autoComplete="email" onChange={(event) => setAuthEmail(event.target.value)} required type="email" value={authEmail} /></label>
                    <label className="form-field"><span>Password</span><input autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} minLength={6} onChange={(event) => setAuthPassword(event.target.value)} required type="password" value={authPassword} /></label>
                    <button className="save-event-button" type="submit">{authMode === 'signup' ? 'Create account' : 'Sign in'}</button>
                  </form>
                </div>
              )}
            </section>
            <section className="settings-card">
              <div className="settings-card-heading"><div><h2>Storage manager</h2><p>Files are private to your account.</p></div></div>
              <div className="storage-meter-label"><span>{formatBytes(storageUsed)} used</span><span>Plan limits depend on Firebase billing.</span></div>
              <button className="text-action" onClick={() => setPage('files')} type="button">Open file manager →</button>
            </section>
          </main>
        )}

        {page === 'search' && (
          <main className="feature-main search-page">
            <div className="feature-heading"><div><p className="eyebrow">A LITTLE FINDING, A LOT OF TIME SAVED</p><h1>Search</h1><p>Appointments, notes, day tiles, and files in one place.</p></div></div>
            {dataLoading ? <p className="empty-feature">Loading your synced items…</p> : searchResults.length ? (
              <div className="search-results">
                {searchResults.map((result) => (
                  <button className="search-result" key={`${result.kind}-${result.id}`} onClick={() => selectSearchResult(result)} type="button">
                    <span className={`search-result-kind ${result.kind.toLowerCase()}`}>{result.kind}</span>
                    <span className="search-result-text"><strong>{result.title}</strong><span>{result.summary}</span></span>
                    <span className="upcoming-arrow">→</span>
                  </button>
                ))}
              </div>
            ) : <div className="empty-files"><span>⌕</span><h2>No matches found</h2><p>Try a different title, note, category, or file name.</p></div>}
          </main>
        )}
      </div>

      {notice && (
        <div aria-live="polite" className={`app-notice ${notice.tone}`} role={notice.tone === 'error' ? 'alert' : 'status'}>
          <span>{notice.message}</span>
          <button aria-label="Dismiss message" onClick={() => setNotice(null)} type="button">×</button>
        </div>
      )}

      {isEventDialogOpen && (
        <div className="dialog-scrim" onMouseDown={() => setIsEventDialogOpen(false)} role="presentation">
          <section aria-labelledby="event-dialog-title" aria-modal="true" className="event-dialog" onMouseDown={(event) => event.stopPropagation()} role="dialog">
            <div className="dialog-heading">
              <div><p className="eyebrow">MAKE A LITTLE PLAN</p><h2 id="event-dialog-title">{eventDraft.id ? 'Edit appointment' : 'New appointment'}</h2></div>
              <button aria-label="Close dialog" className="dialog-close" onClick={() => setIsEventDialogOpen(false)} type="button">×</button>
            </div>
            <form onSubmit={(event) => void saveEvent(event)}>
              <label className="form-field"><span>Appointment</span><input autoFocus onChange={(event) => setEventDraft((current) => ({ ...current, title: event.target.value }))} placeholder="What are you planning?" required value={eventDraft.title} /></label>
              <div className="form-row">
                <label className="form-field"><span>Date</span><input onChange={(event) => setEventDraft((current) => ({ ...current, date: event.target.value }))} required type="date" value={eventDraft.date} /></label>
                <label className="form-field"><span>Time</span><input onChange={(event) => setEventDraft((current) => ({ ...current, time: event.target.value }))} required type="time" value={eventDraft.time} /></label>
              </div>
              <label className="form-field"><span>Category</span><select onChange={(event) => {
                const category = categories.find((item) => item === event.target.value)
                if (category) setEventDraft((current) => ({ ...current, category }))
              }} value={eventDraft.category}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
              <label className="form-field"><span>Details</span><textarea onChange={(event) => setEventDraft((current) => ({ ...current, details: event.target.value }))} placeholder="Add a note or reminder" rows={3} value={eventDraft.details} /></label>
              <div className="dialog-actions">
                <button className="cancel-button" onClick={() => setIsEventDialogOpen(false)} type="button">Cancel</button>
                <button className="save-event-button" type="submit"><Icon name="plus" /> {eventDraft.id ? 'Save changes' : 'Create appointment'}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {tileDraft && (
        <div className="dialog-scrim" onMouseDown={() => setTileDraft(null)} role="presentation">
          <section aria-labelledby="tile-dialog-title" aria-modal="true" className="event-dialog" onMouseDown={(event) => event.stopPropagation()} role="dialog">
            <div className="dialog-heading"><div><p className="eyebrow">A SMALL THING TO REMEMBER</p><h2 id="tile-dialog-title">{tileDraft.id ? 'Edit day tile' : 'New day tile'}</h2></div><button aria-label="Close dialog" className="dialog-close" onClick={() => setTileDraft(null)} type="button">×</button></div>
            <form onSubmit={(event) => void saveTile(event)}>
              <label className="form-field"><span>Title</span><input autoFocus onChange={(event) => setTileDraft((current) => current && ({ ...current, title: event.target.value }))} required value={tileDraft.title} /></label>
              <label className="form-field"><span>Note or link</span><textarea onChange={(event) => setTileDraft((current) => current && ({ ...current, content: event.target.value }))} rows={4} value={tileDraft.content} /></label>
              <label className="form-field"><span>Color</span><select onChange={(event) => setTileDraft((current) => current && ({ ...current, color: event.target.value }))} value={tileDraft.color}>{tileColors.map((color) => <option key={color.value} value={color.value}>{color.name}</option>)}</select></label>
              <div className="dialog-actions"><button className="cancel-button" onClick={() => setTileDraft(null)} type="button">Cancel</button><button className="save-event-button" type="submit">Save tile</button></div>
            </form>
          </section>
        </div>
      )}

      {preview && (
        <div className="dialog-scrim" onMouseDown={() => setPreview(null)} role="presentation">
          <section aria-labelledby="preview-title" aria-modal="true" className="file-preview-dialog" onMouseDown={(event) => event.stopPropagation()} role="dialog">
            <div className="dialog-heading"><div><p className="eyebrow">FILE PREVIEW</p><h2 id="preview-title">{preview.file.name}</h2></div><button aria-label="Close preview" className="dialog-close" onClick={() => setPreview(null)} type="button">×</button></div>
            {preview.file.type.startsWith('image/') ? <img alt={preview.file.name} className="file-preview-content" src={preview.url} /> : preview.file.type === 'application/pdf' ? <iframe className="file-preview-content" src={preview.url} title={`Preview of ${preview.file.name}`} /> : <p>This file type cannot be previewed in the browser. <a href={preview.url} rel="noreferrer" target="_blank">Open or download it</a>.</p>}
            <div className="dialog-actions"><button className="cancel-button" onClick={() => void shareFile(preview.file)} type="button">Share</button><a className="save-event-button" href={preview.url} download={preview.file.name}>Download</a></div>
          </section>
        </div>
      )}
    </div>
  )
}

export default App
