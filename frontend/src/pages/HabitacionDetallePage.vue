<template>
  <q-page class="q-pa-md lg:q-pa-xl" data-testid="room-detail-page">
    <!-- Header -->
    <div v-if="room" class="row items-center gap-md q-mb-lg">
      <q-btn flat round icon="arrow_back" to="/habitaciones" color="grey-7" />
      <div>
        <div class="text-h4 font-bold tracking-tight">Habitación {{ room.number }}</div>
        <div class="text-subtitle2 text-grey-7 q-mt-xs">
          Piso {{ room.floor }} · {{ room.room_type?.name || 'Sin tipo' }}
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-center py-20">
      <q-spinner-dots color="primary" size="40px" />
    </div>

    <div v-else-if="room" class="row q-col-gutter-lg">
      <!-- Info Card - Left -->
      <div class="col-12 col-lg-4">
        <q-card flat bordered class="rounded-borders shadow-1">
          <q-card-section class="bg-grey-2 q-pa-md border-b">
            <div class="row items-center gap-sm">
              <q-icon name="bed" color="primary" size="24px" />
              <div class="text-h6 font-bold">Información</div>
            </div>
          </q-card-section>

          <q-card-section class="q-pa-lg q-gutter-y-md text-sm">
            <div class="row justify-between"><span class="text-grey-7">Número</span><span class="text-weight-bold">{{ room.number }}</span></div>
            <div class="row justify-between"><span class="text-grey-7">Piso</span><span class="text-weight-bold">{{ room.floor }}</span></div>
            <div class="row justify-between"><span class="text-grey-7">Tipo</span><span class="text-weight-bold">{{ room.room_type?.name || '—' }}</span></div>
            <div class="row justify-between"><span class="text-grey-7">Capacidad</span><span class="text-weight-bold">{{ room.capacity }} personas</span></div>
            
            <div class="row justify-between items-center q-pt-sm">
              <span class="text-grey-7">Estado</span>
              <q-badge :color="statusStyle.color" :class="statusStyle.class" class="text-weight-bold text-subtitle2 q-px-md q-py-xs rounded-borders">
                {{ statusLabel }}
              </q-badge>
            </div>

            <q-separator class="q-my-md" />

            <div>
              <div class="text-caption text-weight-bold q-mb-xs">Cambiar Estado</div>
              <q-select
                v-model="room.status"
                :options="statusOptions"
                option-label="label"
                option-value="value"
                emit-value
                map-options
                outlined
                dense
                @update:model-value="updateStatus"
                data-testid="room-status-select"
              />
            </div>

            <div v-if="room.amenities_from_type" class="q-pa-sm bg-grey-1 rounded-borders text-caption text-grey-7 q-mt-md">
              <q-icon name="info" color="grey-7" class="q-mr-xs" />
              Amenities heredados del tipo de habitación. Personalice asignando amenities específicos.
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- Amenities Card - Right -->
      <div class="col-12 col-lg-8">
        <q-card flat bordered class="rounded-borders shadow-1 full-height">
          <q-card-section class="bg-grey-2 q-pa-md border-b row items-center justify-between">
            <div class="row items-center gap-sm">
              <q-icon name="star" color="primary" size="24px" />
              <div class="text-h6 font-bold">Amenities / Inventario</div>
            </div>
            <q-btn
              v-if="isAdmin"
              color="primary"
              icon="save"
              label="Guardar"
              rounded
              unelevated
              no-caps
              size="sm"
              @click="saveAmenities"
              data-testid="save-amenities-btn"
            />
          </q-card-section>

          <q-card-section class="q-pa-lg">
            <div v-if="allAmenities.length === 0" class="text-center q-pa-xl text-grey-7">
              No hay amenities registrados. <router-link to="/amenities" class="text-primary text-weight-bold no-decoration">Crear amenities</router-link>
            </div>
            
            <div v-else class="row q-col-gutter-md">
              <div v-for="am in allAmenities" :key="am.id" class="col-12 col-sm-6">
                <q-item tag="label" class="rounded-borders border q-pa-md transition-colors" :class="selectedAmenities.includes(am.id) ? 'bg-primary-1 border-primary-2' : 'border-grey-2'">
                  <q-item-section avatar>
                    <q-checkbox v-model="selectedAmenities" :val="am.id" :disable="!isAdmin" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label class="text-weight-bold text-sm">{{ am.name }}</q-item-label>
                    <q-item-label caption class="ellipsis">{{ am.description }}</q-item-label>
                  </q-item-section>
                </q-item>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'
import { useAuthStore } from 'src/stores/auth'

const route = useRoute()
const $q = useQuasar()
const authStore = useAuthStore()
const id = route.params.id

const room = ref(null)
const allAmenities = ref([])
const selectedAmenities = ref([])
const loading = ref(true)

const isAdmin = computed(() => authStore.user?.role === 'admin')

const statusOptions = [
  { value: 'disponible', label: 'Disponible' },
  { value: 'reservada', label: 'Reservada' },
  { value: 'ocupada', label: 'Ocupada' },
  { value: 'limpieza', label: 'Limpieza' },
  { value: 'mantenimiento', label: 'Mantenimiento' },
]

const statusStyles = {
  disponible: { color: 'positive-1', class: 'text-positive-10' },
  reservada: { color: 'blue-1', class: 'text-blue-10' },
  ocupada: { color: 'primary-1', class: 'text-primary' },
  limpieza: { color: 'amber-1', class: 'text-amber-10' },
  mantenimiento: { color: 'red-1', class: 'text-red-10' },
}

const statusLabel = computed(() => {
  if (!room.value) return ''
  return room.value.status.charAt(0).toUpperCase() + room.value.status.slice(1)
})

const statusStyle = computed(() => {
  if (!room.value) return { color: 'grey-2', class: 'text-grey-7' }
  return statusStyles[room.value.status] || { color: 'grey-2', class: 'text-grey-7' }
})

async function fetchData () {
  loading.value = true
  try {
    const [roomRes, amenRes] = await Promise.all([
      api.get(`/rooms/${id}`),
      api.get('/amenities'),
    ])
    room.value = roomRes.data
    allAmenities.value = amenRes.data
    selectedAmenities.value = roomRes.data.amenities?.map(a => a.id) || []
  } catch (err) {
    console.error('Error fetching data', err)
  } finally {
    loading.value = false
  }
}

async function updateStatus (newStatus) {
  try {
    await api.put(`/rooms/${id}/status`, { status: newStatus })
    $q.notify({ type: 'positive', message: 'Estado actualizado' })
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error' })
    // Revert status if error
    fetchData()
  }
}

async function saveAmenities () {
  try {
    await api.put(`/rooms/${id}/amenities`, { amenity_ids: selectedAmenities.value })
    $q.notify({ type: 'positive', message: 'Amenities actualizados' })
  } catch {
    $q.notify({ type: 'negative', message: 'Error al guardar amenities' })
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}

.border-b {
  border-bottom: 1px solid #e5e7eb;
}

.border-grey-2 { border-color: #e5e7eb; }

.bg-primary-1 { background-color: rgba(var(--q-primary), 0.1); }
.border-primary-2 { border-color: rgba(var(--q-primary), 0.3); }

.no-decoration {
  text-decoration: none;
}

// Custom colors
.text-amber-10 { color: #451a03; }
.bg-amber-1 { background-color: #fef3c7; }

.bg-positive-1 { background-color: #dcfce7; }
.text-positive-10 { color: #064e3b; }

.bg-blue-1 { background-color: #dbeafe; }
.text-blue-10 { color: #1e3a8a; }

.bg-red-1 { background-color: #fee2e2; }
.text-red-10 { color: #991b1b; }
</style>
