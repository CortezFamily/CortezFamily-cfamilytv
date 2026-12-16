import { getApp, getApps, initializeApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import { deleteObject, getDownloadURL, getStorage, ref, uploadBytes } from 'firebase/storage'
import firebaseConfig, { firebaseConfigured } from './firebaseConfig'
import type { UserCollection } from './types'

const app = firebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null

export const firebaseAuth = app ? getAuth(app) : null
const firestore = app ? getFirestore(app) : null
const storage = app ? getStorage(app) : null

export function observeFirebaseAuth(
  onUser: (user: User | null) => void,
  onError: (error: Error) => void,
) {
  if (!firebaseAuth) throw new Error('Firebase is not configured. Add the web app settings to .env.local.')
  return onAuthStateChanged(firebaseAuth, onUser, onError)
}

function requireFirestore() {
  if (!firestore) throw new Error('Firebase is not configured. Add the web app settings to .env.local.')
  return firestore
}

function requireStorage() {
  if (!storage) throw new Error('Firebase Storage is not configured. Add the web app settings to .env.local.')
  return storage
}

export async function registerWithEmail(email: string, password: string) {
  if (!firebaseAuth) throw new Error('Firebase is not configured. Add the web app settings to .env.local.')
  return createUserWithEmailAndPassword(firebaseAuth, email, password)
}

export async function loginWithEmail(email: string, password: string) {
  if (!firebaseAuth) throw new Error('Firebase is not configured. Add the web app settings to .env.local.')
  return signInWithEmailAndPassword(firebaseAuth, email, password)
}

export async function logout() {
  if (!firebaseAuth) throw new Error('Firebase is not configured. Add the web app settings to .env.local.')
  await signOut(firebaseAuth)
}

export async function updateUserName(user: User, displayName: string) {
  const database = requireFirestore()
  await updateProfile(user, { displayName })
  await setDoc(doc(database, 'users', user.uid), { displayName }, { merge: true })
}

export function observeUserDocuments<T extends { id: string }>(
  userId: string,
  collectionName: UserCollection,
  onDocuments: (documents: T[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const database = requireFirestore()
  return onSnapshot(
    collection(database, 'users', userId, collectionName),
    (result) => onDocuments(result.docs.map((item) => ({ id: item.id, ...item.data() }) as T)),
    onError,
  )
}

export async function saveUserDocument<T extends object>(
  userId: string,
  collectionName: UserCollection,
  id: string,
  value: T,
) {
  const database = requireFirestore()
  await setDoc(doc(database, 'users', userId, collectionName, id), value)
}

export async function removeUserDocument(userId: string, collectionName: UserCollection, id: string) {
  const database = requireFirestore()
  await deleteDoc(doc(database, 'users', userId, collectionName, id))
}

export async function uploadUserFile(userId: string, id: string, file: File) {
  const bucket = requireStorage()
  const safeName = file.name.replace(/[\\/]/g, '_')
  const storagePath = `users/${userId}/files/${id}/${safeName}`
  await uploadBytes(ref(bucket, storagePath), file, { contentType: file.type || 'application/octet-stream' })
  return storagePath
}

export async function getUserFileUrl(storagePath: string) {
  return getDownloadURL(ref(requireStorage(), storagePath))
}

export async function removeUserFile(storagePath: string) {
  await deleteObject(ref(requireStorage(), storagePath))
}
