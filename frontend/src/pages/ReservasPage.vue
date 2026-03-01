<template>
  <q-page class="q-pa-md lg:q-pa-xl" data-testid="reservas-page">
    <!-- Header -->
    <div class="row items-center justify-between q-mb-lg gap-md">
      <div>
        <div class="text-h4 font-bold tracking-tight">Reservas</div>
        <div class="text-subtitle2 text-grey-7 q-mt-xs">{{ total }} reservas registradas</div>
      </div>
      <q-btn
        color="primary"
        icon="add"
        label="Nueva Reserva"
        no-caps
        rounded
        unelevated
        @click="createOpen = true"
        data-testid="create-reservation-btn"
      />
    </div>

    <!-- Filters Card -->
    <q-card flat bordered class="q-mb-lg rounded-borders shadow-1">
      <q-card-section class="q-pa-sm">
        <div class="row q-col-gutter-sm">
          <div class="col-12 col-sm-6 col-md">
            <q-input
              v-model="search"
              placeholder="Buscar por nombre o email..."
              outlined
              dense
              class="rounded-xl"
              data-testid="search-reservations"
              @keydown.enter="fetchReservations"
            >
              <template v-slot:prepend>
                <q-icon name="search" />
              </template>
            </q-input>
          </div>
          
          <div class="col-12 col-sm-6 col-md-3">
            <q-select
              v-model="statusFilter"
              :options="statusOptions"
              outlined
              dense
              emit-value
              map-options
            >
              <template v-slot:prepend>
                <q-icon name="filter_list" />
              </template>
            </q-select>
          </div>
          
          <div class="col-12 col-sm-6 col-md-auto">
            <q-btn outline color="primary" label="Filtrar" no-caps class="full-width q-px-md" @click="fetchReservations" />
          </div>
        </div>
      </q-card-section>
    </q-card>

    <!-- Reservations Table -->
    <q-card flat bordered class="rounded-borders shadow-1 overflow-hidden">
      <q-table
        :rows="reservations"
        :columns="columns"
        row-key="id"
        :loading="loading"
        flat
        bordered
        :pagination="pagination"
        class="no-border-radius"
        no-data-label="Sin reservas registradas"
      >
        <template v-slot:body-cell-guest="props">
          <q-td :props="props">
            <div class="text-weight-bold">{{ props.row.guest_name }}</div>
            <div class="text-caption text-grey-7">{{ props.row.guest_email }}</div>
          </q-td>
        </template>

        <template v-slot:body-cell-room="props">
          <q-td :props="props">
            <div class="text-weight-medium">{{ props.row.room_number || '—' }}</div>
            <div class="text-caption text-grey-7" style="font-size: 10px">{{ props.row.room_type_name }}</div>
          </q-td>
        </template>

        <template v-slot:body-cell-total="props">
          <q-td :props="props" class="text-weight-bold">
            {{ formatCOP(props.row.total_price) }}
          </q-td>
        </template>

        <template v-slot:body-cell-status="props">
          <q-td :props="props">
            <q-badge
              :class="statusMap[props.row.status]?.style || ''"
              class="text-weight-bold q-px-sm"
              style="font-size: 11px"
            >
              {{ statusMap[props.row.status]?.label || props.row.status }}
            </q-badge>
          </q-td>
        </template>

        <template v-slot:body-cell-actions="props">
          <q-td :props="props" class="text-right q-gutter-x-xs">
            <template v-if="props.row.status === 'pendiente'">
              <q-btn flat round color="blue-7" icon="check_circle" size="sm" @click="openWizard(props.row, 'confirm')" data-testid="confirm-res-btn">
                <q-tooltip>Confirmar</q-tooltip>
              </q-btn>
            </template>
            
            <template v-if="props.row.status === 'confirmada'">
              <q-btn flat round color="emerald-6" icon="login" size="sm" @click="openWizard(props.row, 'checkin')" data-testid="checkin-res-btn">
                <q-tooltip>Check-in</q-tooltip>
              </q-btn>
            </template>
            
            <template v-if="props.row.status === 'en_curso'">
              <q-btn flat round color="slate-7" icon="logout" size="sm" @click="openWizard(props.row, 'checkout')" data-testid="checkout-res-btn">
                <q-tooltip>Check-out</q-tooltip>
              </q-btn>
            </template>

            <q-btn v-if="['pendiente', 'confirmada'].includes(props.row.status)" flat round color="negative" icon="cancel" size="sm" @click="openWizard(props.row, 'cancel')" data-testid="cancel-res-btn">
              <q-tooltip>Cancelar</q-tooltip>
            </q-btn>

            <q-separator vertical inset class="q-mx-xs inline" />

            <q-btn flat round icon="receipt_long" size="sm" @click="$router.push(`/facturacion/${props.row.id}`)" data-testid="invoice-res-btn">
              <q-tooltip>Factura</q-tooltip>
            </q-btn>
            
            <q-btn flat round color="negative" icon="delete" size="sm" @click="handleDelete(props.row.id)" />
          </q-td>
        </template>
      </q-table>
    </q-card>

    <!-- Reservation Dialog -->
    <reservation-dialog
      v-model="createOpen"
      :room-types="roomTypes"
      @save="fetchReservations"
    />

    <!-- Wizard Component -->
    <reservation-wizard
      :reservation="wizardReservation"
      :action="wizardAction"
      :rooms="availableRooms"
      @close="wizardReservation = null"
      @complete="handleWizardComplete"
    />
  </q-page>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'
import { formatCOP } from 'src/utils/format'
import ReservationDialog from 'src/components/ReservationDialog.vue'
import ReservationWizard from 'src/components/ReservationWizard.vue'

const $q = useQuasar()

const reservations = ref([])
const total = ref(0)
const loading = ref(true)
const search = ref('')
const statusFilter = ref('')
const roomTypes = ref([])
const availableRooms = ref([])

const createOpen = ref(false)
const wizardReservation = ref(null)
const wizardAction = ref('')

const statusMap = {
  pendiente: { label: 'Pendiente', style: 'bg-orange-1 text-orange-9' },
  confirmada: { label: 'Confirmada', style: 'bg-blue-1 text-blue-9' },
  en_curso: { label: 'En curso', style: 'bg-emerald-1 text-emerald-9' },
  finalizada: { label: 'Finalizada', style: 'bg-slate-1 text-slate-7' },
  cancelada: { label: 'Cancelada', style: 'bg-red-1 text-red-9' },
  no_show: { label: 'No show', style: 'bg-red-1 text-red-9' },
}

const statusOptions = [
  { label: 'Todos los estados', value: '' },
  ...Object.entries(statusMap).map(([k, v]) => ({ label: v.label, value: k }))
]

const columns = [
  { name: 'guest', align: 'left', label: 'Huésped', field: 'guest_name' },
  { name: 'room', align: 'left', label: 'Habitación', field: 'room_number' },
  { name: 'check_out', align: 'left', label: 'Check-out', field: 'check_out' },
  { name: 'total', align: 'left', label: 'Total', field: 'total_price' },
  { name: 'status', align: 'left', label: 'Estado', field: 'status' },
  { name: 'actions', align: 'right', label: 'Acciones' },
]

const pagination = ref({
  rowsPerPage: 10
})

async function fetchReservations () {
  loading.value = true
  try {
    const params = {}
    if (search.value) params.search = search.value
    if (statusFilter.value) params.status = statusFilter.value
    
    const response = await api.get('/reservations', { params })
    reservations.value = response.data.items
    total.value = response.data.total
  } catch (err) {
    console.error('Error fetching reservations', err)
  } finally {
    loading.value = false
  }
}

async function fetchRoomTypes () {
  try {
    const response = await api.get('/room-types')
    roomTypes.value = response.data
  } catch {
    // Silence error
  }
}

async function fetchAvailableRooms () {
  try {
    const response = await api.get('/rooms?status=disponible&limit=200')
    availableRooms.value = response.data.items || []
  } catch {
    // Silence error
  }
}

function openWizard (res, action) {
  wizardReservation.value = res
  wizardAction.value = action
}

function handleWizardComplete () {
  wizardReservation.value = null
  fetchReservations()
  fetchAvailableRooms()
}

async function handleDelete (id) {
  $q.dialog({
    title: 'Confirmar eliminación',
    message: '¿Estás seguro de eliminar esta reserva?',
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await api.delete(`/reservations/${id}`)
      $q.notify({ type: 'positive', message: 'Reserva eliminada' })
      fetchReservations()
      fetchAvailableRooms()
    } catch {
      $q.notify({ type: 'negative', message: 'Error al eliminar' })
    }
  })
}

onMounted(() => {
  fetchReservations()
  fetchRoomTypes()
  fetchAvailableRooms()
})

watch(statusFilter, () => {
  fetchReservations()
})
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}

.rounded-xl {
  border-radius: 12px;
}

.bg-orange-1 { background-color: #fff7ed; }
.text-orange-9 { color: #7c2d12; }

.bg-blue-1 { background-color: #eff6ff; }
.text-blue-9 { color: #1e3a8a; }

.bg-emerald-1 { background-color: #ecfdf5; }
.text-emerald-9 { color: #064e3b; }
.emerald-6 { color: #059669; }

.bg-red-1 { background-color: #fef2f2; }
.text-red-9 { color: #7f1d1d; }

.bg-slate-1 { background-color: #f1f5f9; }
.text-slate-7 { color: #334155; }
</style>
