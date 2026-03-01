<template>
  <q-page class="q-pa-md lg:q-pa-xl" data-testid="overrides-page">
    <!-- Header -->
    <div class="row items-center justify-between q-mb-lg gap-md">
      <div>
        <div class="text-h4 font-bold tracking-tight">Overrides de Fecha</div>
        <div class="text-subtitle2 text-grey-7 q-mt-xs">Precios especiales para fechas específicas (tienen prioridad sobre temporadas)</div>
      </div>
      <q-btn
        color="primary"
        icon="add"
        label="Nuevo Override"
        no-caps
        rounded
        unelevated
        @click="openCreate"
        data-testid="create-override-btn"
      />
    </div>

    <!-- Table -->
    <q-card flat bordered class="rounded-borders shadow-1 overflow-hidden">
      <q-table
        :rows="overrides"
        :columns="columns"
        row-key="id"
        :loading="loading"
        flat
        bordered
        class="no-border-radius"
        no-data-label="Sin overrides registrados"
        :pagination="{ rowsPerPage: 0 }"
        hide-pagination
      >
        <template v-slot:body-cell-date="props">
          <q-td :props="props" class="text-weight-bold">
            {{ props.row.date }}
          </q-td>
        </template>

        <template v-slot:body-cell-price="props">
          <q-td :props="props" class="text-weight-bold text-primary">
            {{ formatCOP(props.row.price) }}
          </q-td>
        </template>

        <template v-slot:body-cell-actions="props">
          <q-td :props="props" class="text-right q-gutter-x-sm">
            <q-btn flat round color="primary" icon="edit" size="sm" @click="openEdit(props.row)" data-testid="edit-override-btn" />
            <q-btn flat round color="negative" icon="delete" size="sm" @click="handleDelete(props.row.id)" data-testid="delete-override-btn" />
          </q-td>
        </template>
      </q-table>
    </q-card>

    <!-- Create/Edit Dialog -->
    <q-dialog v-model="showDialog" persistent>
      <q-card style="min-width: 400px; max-width: 500px;" class="rounded-borders" data-testid="override-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 font-bold">{{ dialogMode === 'create' ? 'Nuevo Override' : 'Editar Override' }}</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-gutter-y-md">
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Fecha *</div>
            <q-input v-model="form.date" type="date" outlined dense data-testid="override-date-input" />
          </div>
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
              data-testid="override-type-select"
            />
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Precio (COP) *</div>
            <q-input v-model.number="form.price" type="number" outlined dense data-testid="override-price-input" />
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
          <q-btn unelevated label="Guardar" color="primary" rounded class="q-px-lg" @click="handleSave" no-caps data-testid="save-override-btn" />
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

const overrides = ref([])
const roomTypes = ref([])
const loading = ref(true)

const showDialog = ref(false)
const dialogMode = ref('create')
const selectedId = ref(null)
const form = ref({
  date: '',
  room_type_id: '',
  price: 0
})

const columns = [
  { name: 'date', align: 'left', label: 'Fecha', field: 'date', sortable: true },
  { name: 'room_type_name', align: 'left', label: 'Tipo de Habitación', field: 'room_type_name', sortable: true },
  { name: 'price', align: 'left', label: 'Precio', field: 'price', sortable: true },
  { name: 'actions', align: 'right', label: 'Acciones' },
]

async function fetchData () {
  loading.value = true
  try {
    const [or, tr] = await Promise.all([
      api.get('/date-overrides'),
      api.get('/room-types')
    ])
    overrides.value = or.data
    roomTypes.value = tr.data
  } catch (err) {
    console.error('Error fetching overrides', err)
  } finally {
    loading.value = false
  }
}

function openCreate () {
  dialogMode.value = 'create'
  form.value = { date: '', room_type_id: roomTypes.value[0]?.id || '', price: 0 }
  showDialog.value = true
}

function openEdit (item) {
  dialogMode.value = 'edit'
  selectedId.value = item.id
  form.value = {
    date: item.date,
    room_type_id: item.room_type_id,
    price: item.price
  }
  showDialog.value = true
}

async function handleSave () {
  if (!form.value.date || !form.value.room_type_id || form.value.price === null) {
    $q.notify({ type: 'negative', message: 'Complete todos los campos' })
    return
  }
  
  try {
    if (dialogMode.value === 'create') {
      await api.post('/date-overrides', form.value)
      $q.notify({ type: 'positive', message: 'Override creado' })
    } else {
      await api.put(`/date-overrides/${selectedId.value}`, form.value)
      $q.notify({ type: 'positive', message: 'Override actualizado' })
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
    message: '¿Estás seguro de eliminar este override?',
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await api.delete(`/date-overrides/${id}`)
      $q.notify({ type: 'positive', message: 'Override eliminado' })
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
