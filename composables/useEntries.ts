import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore'

export interface Entry {
  id: string
  title: string
  content: string
  date: string // YYYY-MM-DD
  tagIds: string[]
  createdAt?: Timestamp
  updatedAt?: Timestamp
}

export interface Tag {
  id: string
  name: string
  color?: string
  createdAt?: Timestamp
}

export function useEntries() {
  const { $firebase } = useNuxtApp()
  const { user } = useAuth()

  function entriesCol() {
    if (!user.value) throw new Error('not authenticated')
    return collection($firebase.db, 'users', user.value.uid, 'entries')
  }

  function tagsCol() {
    if (!user.value) throw new Error('not authenticated')
    return collection($firebase.db, 'users', user.value.uid, 'tags')
  }

  async function listEntries(filters?: { tagId?: string; from?: string; to?: string }): Promise<Entry[]> {
    const constraints = [orderBy('date', 'desc')]
    if (filters?.tagId) constraints.unshift(where('tagIds', 'array-contains', filters.tagId) as never)
    if (filters?.from) constraints.unshift(where('date', '>=', filters.from) as never)
    if (filters?.to) constraints.unshift(where('date', '<=', filters.to) as never)
    const snap = await getDocs(query(entriesCol(), ...constraints))
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Entry, 'id'>) }))
  }

  async function getEntry(id: string): Promise<Entry | null> {
    const snap = await getDoc(doc(entriesCol(), id))
    return snap.exists() ? ({ id: snap.id, ...(snap.data() as Omit<Entry, 'id'>) }) : null
  }

  async function createEntry(input: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>) {
    const ref = await addDoc(entriesCol(), {
      ...input,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    return ref.id
  }

  async function updateEntry(id: string, input: Partial<Omit<Entry, 'id' | 'createdAt'>>) {
    await updateDoc(doc(entriesCol(), id), { ...input, updatedAt: serverTimestamp() })
  }

  async function removeEntry(id: string) {
    await deleteDoc(doc(entriesCol(), id))
  }

  async function listTags(): Promise<Tag[]> {
    const snap = await getDocs(query(tagsCol(), orderBy('name')))
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Tag, 'id'>) }))
  }

  async function createTag(name: string, color?: string): Promise<string> {
    const ref = await addDoc(tagsCol(), { name, color: color ?? null, createdAt: serverTimestamp() })
    return ref.id
  }

  async function updateTag(id: string, name: string, color?: string) {
    await updateDoc(doc(tagsCol(), id), { name, color: color ?? null })
  }

  async function removeTag(id: string) {
    await deleteDoc(doc(tagsCol(), id))
  }

  return { listEntries, getEntry, createEntry, updateEntry, removeEntry, listTags, createTag, updateTag, removeTag }
}
