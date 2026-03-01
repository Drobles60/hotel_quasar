<template>
  <q-page class="q-pa-md lg:q-pa-xl" data-testid="tarifas-page">
    <!-- Header -->
    <div class="row items-center justify-between q-mb-lg gap-md">
      <div>
        <div class="text-h4 font-bold tracking-tight">Tarifas</div>
        <div class="text-subtitle2 text-grey-7 q-mt-xs">Configuración de precios base por tipo de habitación</div>
      </div>
      <q-btn
        color="primary"
        icon="add"
        label="Nueva Tarifa"
        no-caps
        rounded
        unelevated
        @click="openCreate"
        data-testid="create-rate-btn"
      />
    </div>

    <!-- Table -->
    <q-card flat bordered class="rounded-borders shadow-1 overflow-hidden">
      <q-table
        :rows="rates"
        :columns="columns"
        row-key="id"
        :loading="loading"
        flat
        bordered
        class="no-border-radius"
        no-data-label="Sin tarifas configuradas"
        :pagination="{ rowsPerPage: 0 }"
        hide-pagination
      >
        <template v-slot:body-cell-base_price="props">
          <q-td :props="props" class="text-weight-bold text-primary">
            {{ formatCOP(props.row.base_price) }}
          </q-td>
        </template>

        <template v-slot:body-cell-weekend_price="props">
          <q-td :props="props">
            {{ formatCOP(props.row.weekend_price) }}
          </q-td>
        </template>

        <template v-slot:body-cell-actions="props">
          <q-td :props="props" class="text-right q-gutter-x-sm">
            <q-btn flat round color="primary" icon="edit" size="sm" @click="openEdit(props.row)" data-testid="edit-rate-btn" />
            <q-btn flat round color="negative" icon="delete" size="sm" @click="handleDelete(props.row.id)" data-testid="delete-rate-btn" />
          </q-td>
        </template>
      </q-table>
    </q-card>

    <!-- Create/Edit Dialog -->
    <q-dialog v-model="showDialog" persistent>
      <q-card style="min-width: 400px; max-width: 500px;" class="rounded-borders" data-testid="rate-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 font-bold">{{ dialogMode === 'create' ? 'Nueva Tarifa' : 'Editar Tarifa' }}</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-gutter-y-md">
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Tipo de Habitación *</div>
            <q-select
              v-model="form.room_type_id"
              :options="roomTypes"
              option-label="name"
              option-value="id"
              emit-value
              map-options
              outlined
              dense
              data-testid="rate-type-select"
            />
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Precio Base por Noche (COP) *</div>
            <q-input v-model.number="form.base_price" type="number" outlined dense data-testid="rate-base-input" />
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Precio Fin de Semana (COP)</div>
            <q-input v-model.number="form.weekend_price" type="number" outlined dense data-testid="rate-weekend-input" />
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
          <q-btn unelevated label="Guardar" color="primary" rounded class="q-px-lg" @click="handleSave" no-caps data-testid="save-rate-btn" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'
import { formatCOP } from 'src/utils/format'

const $q = useQuasar()

const rates = ref([])
const roomTypes = ref([])
const loading = ref(true)

const showDialog = ref(false)
const dialogMode = ref('create')
const selectedId = ref(null)
const form = ref({
  room_type_id: '',
  base_price: 0,
  weekend_price: 0
})

const columns = [
  { name: 'room_type_name', align: 'left', label: 'Tipo de Habitación', field: 'room_type_name', sortable: true },
  { name: 'base_price', align: 'left', label: 'Precio Base / Noche', field: 'base_price', sortable: true },
  { name: 'weekend_price', align: 'left', label: 'Precio Fin de Semana', field: 'weekend_price', sortable: true },
  { name: 'actions', align: 'right', label: 'Acciones' },
]

async function fetchData () {
  loading.value = true
  try {
    const [rr, tr] = await Promise.all([
      api.get('/rates'),
      api.get('/room-types')
    ])
    rates.value = rr.data
    roomTypes.value = tr.data
  } catch (err) {
    console.error('Error fetching rates', err)
  } finally {
    loading.value = false
  }
}

function openCreate () {
  dialogMode.value = 'create'
  form.value = { room_type_id: roomTypes.value[0]?.id || '', base_price: 0, weekend_price: 0 }
  showDialog.value = true
}

function openEdit (item) {
  dialogMode.value = 'edit'
  selectedId.value = item.id
  form.value = {
    room_type_id: item.room_type_id,
    base_price: item.base_price,
    weekend_price: item.weekend_price
  }
  showDialog.value = true
}

async function handleSave () {
  if (!form.value.room_type_id || form.value.base_price === null) {
    $q.notify({ type: 'negative', message: 'Complete los campos requeridos' })
    return
  }
  
  try {
    if (dialogMode.value === 'create') {
      await api.post('/rates', form.value)
      $q.notify({ type: 'positive', message: 'Tarifa creada' })
    } else {
      await api.put(`/rates/${selectedId.value}`, form.value)
      $q.notify({ type: 'positive', message: 'Tarifa actualizada' })
    }
    showDialog.value = false
    fetchData()
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error' })
  }
}

async function handleDelete (id) {
  $q.dialog({
    title: 'Confirmar eliminación',
    message: '¿Estás seguro de eliminar esta tarifa?',
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await api.delete(`/rates/${id}`)
      $q.notify({ type: 'positive', message: 'Tarifa eliminada' })
      fetchData()
    } catch {
      $q.notify({ type: 'negative', message: 'Error al eliminar' })
    }
  })
}

onMounted(() => {
  fetchData()
})
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}
</style>
