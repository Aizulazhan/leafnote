<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import {
  Plus, X, Moon, Sun, Search, Pin, PinOff, LayoutGrid, List, ChevronDown, ArrowDownWideNarrow,
  Ellipsis, Pencil, Trash2, Check, Clock3, NotebookPen, SearchX, BriefcaseBusiness, UserRound,
  Lightbulb, Plane, Layers, CircleAlert
} from '@lucide/vue'
import { categories, titleLimit, contentLimit } from '../shared.js'
import { request } from './api.js'
import Meadow from './Meadow.vue'

const categoryIcons = { Work: BriefcaseBusiness, Personal: UserRound, Travel: Plane, Ideas: Lightbulb }
const filters = ['All notes', 'Pinned', ...categories]
const sorts = ['Last edited', 'Date created', 'Title A–Z']
const notes = ref([])
const filter = ref('All notes')
const query = ref('')
const sort = ref(sorts[0])
const view = ref(localStorage.getItem('layout') === 'list' ? 'list' : 'grid')
const dark = ref(localStorage.getItem('theme') === 'dark')
const now = ref(Date.now())
const loading = ref(true)
const loadError = ref('')
const busy = ref(false)
const feedback = ref('')
const formError = ref('')
const popup = ref(null)
const dialog = ref(null)
const search = ref(null)
const draft = ref({})
const mode = ref('')
let feedbackTimer, clock
const pinned = computed(() => notes.value.filter(n => n.pinned).length)
const visible = computed(() => {
  const term = query.value.trim().toLowerCase()
  return notes.value.filter(n => {
    const match = filter.value === 'All notes' || filter.value === n.category ||
      (filter.value === 'Pinned' && n.pinned)
    return match && (n.title + ' ' + n.content).toLowerCase().includes(term)
  }).sort((a, b) => {
    if (a.pinned !== b.pinned) return Number(b.pinned) - Number(a.pinned)
    if (sort.value === sorts[2]) return a.title.localeCompare(b.title)
    return sort.value === sorts[1] ? b.createdAt - a.createdAt : b.updatedAt - a.updatedAt
  })
})

function edited(time) {
  const minutes = Math.floor((now.value - time) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return minutes + (minutes === 1 ? ' minute ago' : ' minutes ago')
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return hours + (hours === 1 ? ' hour ago' : ' hours ago')
  if (hours < 48) return 'Yesterday'
  return new Date(time).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric',
    year: new Date(time).getFullYear() !== new Date(now.value).getFullYear() ? 'numeric' : undefined
  })
}

function setView(name) {
  view.value = name
  localStorage.setItem('layout', name)
}
function toggleTheme() {
  dark.value = !dark.value
  localStorage.setItem('theme', dark.value ? 'dark' : 'light')
}
function togglePopup(key) {
  popup.value = popup.value === key ? null : key
}
function closePopups(event) {
  if (!event.target.closest('.dropdown')) popup.value = null
}
function shortcuts(event) {
  if (dialog.value.open) return
  if (event.key === 'Escape') {
    if (popup.value) popup.value = null
    else if (event.target === search.value) search.value.blur()
  }
  if (event.key === '/' && event.target !== search.value && !event.ctrlKey && !event.metaKey) {
    event.preventDefault()
    search.value.focus()
  }
}
function notify(text) {
  clearTimeout(feedbackTimer)
  feedback.value = text
  feedbackTimer = setTimeout(() => feedback.value = '', 3500)
}
function resetFilters() {
  query.value = ''
  filter.value = 'All notes'
}
async function load() {
  loading.value = true
  loadError.value = ''
  try {
    await request('notebook', 'POST')
    notes.value = await request('notes')
    now.value = Date.now()
  } catch (err) {
    loadError.value = err.message
  } finally {
    loading.value = false
  }
}

async function openEditor(note, action = 'edit') {
  popup.value = null
  mode.value = action
  draft.value = note ? { ...note } : {
    title: '', content: '', category: categories.includes(filter.value) ? filter.value : 'Personal',
    pinned: filter.value === 'Pinned'
  }
  formError.value = ''
  await nextTick()
  dialog.value.showModal()
  dialog.value.querySelector(action === 'delete' ? '.cancel' : 'input').focus()
}

async function change(action, note) {
  if (busy.value) return
  busy.value = true
  formError.value = ''
  try {
    if (action === 'delete') {
      await request('notes/' + note.id, 'DELETE')
      notes.value = notes.value.filter(n => n.id !== note.id)
      notify('Note deleted')
    } else {
      const { title, content, category, pinned } = note
      const saved = await request(note.id ? 'notes/' + note.id : 'notes', note.id ? 'PUT' : 'POST',
        { title, content, category, pinned: action === 'pin' ? !pinned : pinned })
      notes.value = [saved, ...notes.value.filter(n => n.id !== saved.id)]
      now.value = Date.now()
      if (action !== 'pin') {
        if (!visible.value.some(n => n.id === saved.id)) resetFilters()
        notify(note.id ? 'Changes saved' : 'Note created')
      }
    }
    if (action !== 'pin') dialog.value.close()
  } catch (err) {
    if (action === 'pin') notify(err.message)
    else formError.value = err.message
  } finally {
    busy.value = false
  }
}

onMounted(() => {
  load()
  clock = setInterval(() => now.value = Date.now(), 30000)
  document.addEventListener('keydown', shortcuts)
  document.addEventListener('click', closePopups)
})
onUnmounted(() => {
  clearInterval(clock)
  clearTimeout(feedbackTimer)
  document.removeEventListener('keydown', shortcuts)
  document.removeEventListener('click', closePopups)
})
</script>

<template>
  <div class="page" :class="{ dark }">
    <header>
      <div class="wrap top">
        <div class="brand"><img src="/leaf.svg" width="36" height="36" alt="">Leafnote</div>
        <label class="search">
          <Search :size="19"/>
          <input v-model="query" ref="search" placeholder="Search notes..." aria-label="Search notes">
          <button v-if="query" class="icon" aria-label="Clear search" @click="query = ''"><X/></button>
          <kbd v-else>/</kbd>
        </label>
        <div class="tools">
          <button class="icon theme" :aria-label="dark ? 'Use light theme' : 'Use dark theme'" @click="toggleTheme">
            <Sun v-if="dark"/><Moon v-else/>
          </button>
          <button class="primary" :disabled="loading || !!loadError" @click="openEditor()"><Plus :size="20"/>New note</button>
        </div>
      </div>
    </header>

    <main class="wrap">
      <section class="banner">
        <Meadow/>
        <div>
          <h1>My notes</h1>
          <p v-if="!loading && !loadError">{{ notes.length }} {{ notes.length === 1 ? 'note' : 'notes' }} <span>·</span> {{ pinned }} pinned</p>
        </div>
      </section>

      <div class="toolbar">
        <div class="filters" role="group" aria-label="Filter notes">
          <button v-for="item in filters" :key="item" :aria-pressed="filter === item" @click="filter = item">
            <Layers v-if="item === 'All notes'" :size="16"/>
            <Pin v-else-if="item === 'Pinned'" :size="16"/>
            <i v-else :class="item"></i>{{ item }}
          </button>
        </div>
        <div class="options">
          <div class="dropdown">
            <button class="sort" :aria-expanded="popup === 'sort'" @click="togglePopup('sort')">
              <ArrowDownWideNarrow :size="18"/>{{ sort }}<ChevronDown :size="15"/>
            </button>
            <div class="menu" v-if="popup === 'sort'">
              <button v-for="item in sorts" :key="item" @click="sort = item; popup = null">
                {{ item }} <Check v-if="item === sort" :size="16"/>
              </button>
            </div>
          </div>
          <div class="views" role="group" aria-label="Layout">
            <button class="icon" aria-label="Grid view" :aria-pressed="view === 'grid'" @click="setView('grid')"><LayoutGrid/></button>
            <button class="icon" aria-label="List view" :aria-pressed="view === 'list'" @click="setView('list')"><List/></button>
          </div>
        </div>
      </div>

      <div v-if="loadError" class="empty" role="alert"><CircleAlert/><h2>Couldn’t load notes</h2>{{ loadError }}<button class="primary" @click="load">Try again</button></div>
      <div v-else-if="loading" class="empty" role="status">Loading notes…</div>
      <section v-else-if="visible.length" class="notes" :class="view" aria-label="Notes">
        <article v-for="note in visible" :key="note.id" :class="note.category">
          <div class="tag"><component :is="categoryIcons[note.category]" :size="15"/>{{ note.category }}</div>
          <div class="actions">
            <button class="icon pin" :aria-label="(note.pinned ? 'Unpin ' : 'Pin ') + note.title"
              :aria-pressed="note.pinned" :disabled="busy" @click="change('pin', note)">
              <Pin :fill="note.pinned ? 'currentColor' : 'none'"/>
            </button>
            <div class="dropdown">
              <button class="icon" :aria-label="'More options for ' + note.title" :aria-expanded="popup === note.id" @click="togglePopup(note.id)"><Ellipsis/></button>
              <div v-if="popup === note.id" class="menu">
                <button @click="openEditor(note)"><Pencil/>Edit note</button>
                <button class="danger" @click="openEditor(note, 'delete')"><Trash2/>Delete</button>
              </div>
            </div>
          </div>
          <div class="copy">
            <h2><button @click="openEditor(note)">{{ note.title }}</button></h2>
            <p>{{ note.content }}</p>
          </div>
          <time :datetime="new Date(note.updatedAt).toISOString()" :title="new Date(note.updatedAt).toLocaleString()">
            <Clock3 :size="14"/>{{ edited(note.updatedAt) }}
          </time>
        </article>
      </section>
      <div v-else-if="notes.length" class="empty"><SearchX/><h2>No matching notes</h2><button class="secondary" @click="resetFilters">Show all notes</button></div>
      <div v-else class="empty"><NotebookPen/><h2>Your notebook is empty</h2><button class="primary" @click="openEditor()">Create your first note</button></div>
    </main>

    <dialog ref="dialog" aria-labelledby="dialog-title" @cancel="busy && $event.preventDefault()">
      <form @submit.prevent="change(mode, draft)">
        <div class="modal-head">
          <h2 id="dialog-title">{{ mode === 'delete' ? 'Delete note?' : draft.id ? 'Edit note' : 'New note' }}</h2>
          <button class="icon" type="button" aria-label="Close" :disabled="busy" @click="dialog.close()"><X/></button>
        </div>
        <p v-if="mode === 'delete'" class="warning">“{{ draft.title }}” will be permanently deleted. This action can’t be undone.</p>
        <template v-else>
          <label>Title<input v-model="draft.title" required :maxlength="titleLimit" placeholder="Note title"></label>
          <label>Content<textarea v-model="draft.content" required :maxlength="contentLimit" placeholder="Start writing…"></textarea></label>
          <div class="details">
            <label>Category<select v-model="draft.category"><option v-for="name in categories" :key="name">{{ name }}</option></select><ChevronDown :size="17"/></label>
            <button type="button" class="secondary" :aria-pressed="draft.pinned" @click="draft.pinned = !draft.pinned">
              <component :is="draft.pinned ? PinOff : Pin" :size="16"/>{{ draft.pinned ? 'Unpin' : 'Pin note' }}
            </button>
          </div>
        </template>
        <p v-if="formError" class="danger" role="alert">{{ formError }}</p>
        <div class="modal-foot">
          <button type="button" class="secondary cancel" :disabled="busy" @click="dialog.close()">Cancel</button>
          <button class="primary" :class="{ destructive: mode === 'delete' }" :disabled="busy">
            {{ mode === 'delete' ? 'Delete note' : draft.id ? 'Save changes' : 'Create note' }}
          </button>
        </div>
      </form>
    </dialog>
    <div role="status"><Transition><div v-if="feedback" class="toast">{{ feedback }}</div></Transition></div>
  </div>
</template>
