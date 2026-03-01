<template>
  <q-page class="q-pa-md" data-testid="habitaciones-board">

    <!-- ── Page Header ───────────────────────────── -->
    <div class="page-header q-mb-lg animate-fade-up">
      <div>
        <div class="page-title">
          <span class="font-serif">Tablero de Habitaciones</span>
        </div>
        <div class="page-subtitle">{{ rooms.length }} habitaciones registradas</div>
      </div>
      <q-btn
        v-if="auth.user?.role === 'admin'"
        color="primary"
        icon="add"
        label="Nueva Habitación"
        no-caps unelevated
        class="create-btn"
        @click="createDialog = true"
        data-testid="create-room-btn"
      />
    </div>

    <!-- ── Status Pills ───────────────────────────── -->
    <div class="status-pills q-mb-lg animate-fade-up" style="animation-delay:50ms" data-testid="status-pills">
      <!-- All -->
      <button
        class="pill"
        :class="statusFilter === 'todos' ? 'pill--active' : ''"
        @click="statusFilter = 'todos'"
      >
        <span>Todos</span>
        <span class="pill-badge">{{ rooms.length }}</span>
      </button>

      <!-- Per status -->
      <button
        v-for="s in stats" :key="s.key"
        class="pill"
        :class="statusFilter === s.key ? `pill--active pill--${s.key}` : ''"
        @click="statusFilter = s.key"
      >
        <span class="pill-dot" :style="`background:${s.color}`" />
        <span>{{ s.label }}</span>
        <span class="pill-badge">{{ s.count }}</span>
      </button>
    </div>

    <!-- ── Filters ─────────────────────────────────── -->
    <div class="filters-bar q-mb-lg animate-fade-up" style="animation-delay:100ms">
      <q-input
        v-model="search"
        placeholder="Buscar por número o tipo..."
        outlined dense
        class="filter-input col"
        data-testid="search-input"
      >
        <template v-slot:prepend>
          <q-icon name="search" size="18px" color="grey-5" />
        </template>
      </q-input>

      <q-select
        v-model="floorFilter"
        :options="floorOptions"
        outlined dense emit-value map-options
        class="filter-select"
        data-testid="floor-filter"
      >
        <template v-slot:prepend>
          <q-icon name="layers" size="18px" color="grey-5" />
        </template>
      </q-select>

      <q-select
        v-model="typeFilter"
        :options="typeOptions"
        outlined dense emit-value map-options
        class="filter-select"
        data-testid="type-filter"
      >
        <template v-slot:prepend>
          <q-icon name="bed" size="18px" color="grey-5" />
        </template>
      </q-select>

      <q-btn
        flat color="grey-6" label="Reiniciar" no-caps icon="refresh"
        class="reset-btn"
        @click="resetFilters"
      />
    </div>

    <!-- ── Loading ────────────────────────────────── -->
    <div v-if="loading" class="flex flex-center q-py-xl">
      <q-spinner-dots color="primary" size="40px" />
    </div>

    <!-- ── Empty State ────────────────────────────── -->
    <div v-else-if="filteredRooms.length === 0" class="empty-state animate-fade-up">
      <q-icon name="bed" size="56px" class="q-mb-md" />
      <div class="text-h6 q-mb-xs">Sin habitaciones encontradas</div>
      <div class="text-body2">Intenta cambiar los filtros o agrega una nueva habitación.</div>
    </div>

    <!-- ── Rooms Grid ─────────────────────────────── -->
    <div v-else class="rooms-grid stagger-children animate-fade-up" style="animation-delay:150ms" data-testid="rooms-grid">
      <div
        v-for="room in filteredRooms"
        :key="room.id"
        class="animate-fade-up"
      >
        <room-card :room="room" @click="openRoom" />
      </div>
    </div>

    <!-- ── Room Modal ─────────────────────────────── -->
    <room-modal v-model="modalOpen" :room="selectedRoom" @update="fetchRooms" />

    <!-- ── Create Room Dialog ─────────────────────── -->
    <q-dialog v-model="createDialog" persistent>
      <q-card class="create-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 font-serif text-weight-bold">Nueva Habitación</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-gutter-y-md q-pt-md">
          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <div class="field-label">Número *</div>
              <q-input v-model="createForm.number" outlined dense data-testid="room-number-input" />
            </div>
            <div class="col-6">
              <div class="field-label">Piso</div>
              <q-input v-model.number="createForm.floor" type="number" outlined dense />
            </div>
          </div>
          <div>
            <div class="field-label">Tipo de habitación *</div>
            <q-select
              v-model="createForm.room_type_id"
              :options="roomTypes"
              option-label="name" option-value="id"
              emit-value map-options
              outlined dense
            />
          </div>
          <div>
            <div class="field-label">Capacidad</div>
            <q-input v-model.number="createForm.capacity" type="number" outlined dense />
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md q-pt-sm">
          <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
          <q-btn
            unelevated label="Crear Habitación" color="primary"
            rounded class="q-px-lg"
            @click="handleCreate" no-caps
            data-testid="save-room-btn"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

  </q-page>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'
import { useAuthStore } from 'src/stores/auth'
import RoomCard from 'src/components/RoomCard.vue'
import RoomModal from 'src/components/RoomModal.vue'

const $q = useQuasar()
const auth = useAuthStore()

const rooms = ref([])
const loading = ref(true)
const search = ref('')
const statusFilter = ref('todos')
const floorFilter = ref('todos')
const typeFilter = ref('todos')
const roomTypes = ref([])

const selectedRoom = ref(null)
const modalOpen = ref(false)
const createDialog = ref(false)

const createForm = ref({
  number: '', floor: 1, room_type_id: '', capacity: 2, status: 'disponible', notes: ''
})

const statusConfig = {
  disponible:    { color: '#10b981', label: 'Disponible' },
  reservada:     { color: '#f59e0b', label: 'Reservada' },
  ocupada:       { color: '#ef4444', label: 'Ocupada' },
  limpieza:      { color: '#3b82f6', label: 'Limpieza' },
  mantenimiento: { color: '#a855f7', label: 'Mantenimiento' },
}

async function fetchRooms() {
  loading.value = true
  try {
    const params = { limit: 200 }
    if (search.value) params.search = search.value
    if (statusFilter.value !== 'todos') params.status = statusFilter.value
    if (typeFilter.value !== 'todos') params.room_type_id = typeFilter.value
    const response = await api.get('/rooms', { params })
    rooms.value = response.data.items
  } catch (err) {
    console.error('Error fetching rooms', err)
  } finally {
    loading.value = false
  }
}

async function fetchRoomTypes() {
  try {
    const response = await api.get('/room-types')
    roomTypes.value = response.data
    if (roomTypes.value.length > 0) createForm.value.room_type_id = roomTypes.value[0].id
  } catch { /* no types loaded yet */ }
}

const floorOptions = computed(() => {
  const floors = [...new Set(rooms.value.map(r => r.floor))].sort((a, b) => a - b)
  return [{ label: 'Todos los pisos', value: 'todos' }, ...floors.map(f => ({ label: `Piso ${f}`, value: f }))]
})

const typeOptions = computed(() =>
  [{ label: 'Todos los tipos', value: 'todos' }, ...roomTypes.value.map(t => ({ label: t.name, value: t.id }))]
)

const filteredRooms = computed(() => {
  let filtered = rooms.value
  if (floorFilter.value !== 'todos') filtered = filtered.filter(rm => rm.floor === floorFilter.value)
  return filtered
})

const stats = computed(() =>
  Object.entries(statusConfig).map(([key, cfg]) => ({
    key, ...cfg,
    count: rooms.value.filter(r => r.status === key).length
  }))
)

function resetFilters() {
  search.value = ''
  statusFilter.value = 'todos'
  floorFilter.value = 'todos'
  typeFilter.value = 'todos'
}

function openRoom(room) {
  selectedRoom.value = room
  modalOpen.value = true
}

async function handleCreate() {
  if (!createForm.value.number || !createForm.value.room_type_id) {
    $q.notify({ type: 'negative', message: 'Complete los campos obligatorios' })
    return
  }
  try {
    await api.post('/rooms', createForm.value)
    $q.notify({ type: 'positive', message: 'Habitación creada' })
    createDialog.value = false
    fetchRooms()
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error al crear' })
  }
}

watch([search, statusFilter, typeFilter], () => fetchRooms())

onMounted(() => {
  fetchRooms()
  fetchRoomTypes()
})
</script>

<style lang="scss" scoped>
.font-serif { font-family: 'Playfair Display', serif; }

/* ── Page Header ─────────────────────────────── */
.page-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.page-title {
  font-size: 26px;
  font-weight: 700;
  color: #111827;
  line-height: 1.2;
}
.page-subtitle {
  font-size: 13px;
  color: #9ca3af;
  margin-top: 4px;
  font-weight: 500;
}
.create-btn {
  border-radius: 10px;
  padding: 8px 20px;
}

/* ── Status Pills ─────────────────────────────── */
.status-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 14px;
  border-radius: 999px;
  border: 1.5px solid #e5e7eb;
  background: #ffffff;
  color: #6b7280;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 160ms cubic-bezier(.4,0,.2,1);
  &:hover { border-color: #d1d5db; background: #f9fafb; color: #374151; }
}
.pill--active {
  background: var(--q-primary, #db6e37) !important;
  border-color: var(--q-primary, #db6e37) !important;
  color: #ffffff !important;
  .pill-badge { background: rgba(255,255,255,0.25) !important; color: #fff !important; }
  .pill-dot { box-shadow: 0 0 0 2px rgba(255,255,255,0.4); }
}
.pill-dot {
  width: 8px; height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.pill-badge {
  background: #f3f4f6;
  color: #6b7280;
  font-size: 11px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 999px;
  min-width: 20px;
  text-align: center;
}

/* ── Filters Bar ──────────────────────────────── */
.filters-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  background: #ffffff;
  border: 1px solid #f0f0f0;
  border-radius: 12px;
  padding: 12px 14px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.04);
}
.filter-input { min-width: 180px; flex: 1; }
.filter-select { width: 160px; }
.reset-btn { border-radius: 8px; }

/* ── Rooms Grid ───────────────────────────────── */
.rooms-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 14px;
}

/* ── Empty State ──────────────────────────────── */
.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #9ca3af;
}

/* ── Create Dialog ────────────────────────────── */
.create-dialog {
  width: 400px;
  max-width: 92vw;
  border-radius: 16px !important;
}
.field-label {
  font-size: 12px;
  font-weight: 700;
  color: #374151;
  margin-bottom: 6px;
  letter-spacing: 0.02em;
}

/* Animations */
.animate-fade-up {
  animation: fadeUp 400ms cubic-bezier(.4,0,.2,1) both;
}
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: translateY(0); }
}
</style>
