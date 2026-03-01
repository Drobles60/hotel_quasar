<template>
  <q-page class="q-pa-md lg:q-pa-xl" data-testid="temporadas-page">
    <!-- Header -->
    <div class="row items-center justify-between q-mb-lg gap-md">
      <div>
        <div class="text-h4 font-bold tracking-tight">Temporadas</div>
        <div class="text-subtitle2 text-grey-7 q-mt-xs">Alta y baja temporada con multiplicadores de precio</div>
      </div>
      <q-btn
        color="primary"
        icon="add"
        label="Nueva Temporada"
        no-caps
        rounded
        unelevated
        @click="openCreate"
        data-testid="create-season-btn"
      />
    </div>

    <!-- Table -->
    <q-card flat bordered class="rounded-borders shadow-1 overflow-hidden">
      <q-table
        :rows="seasons"
        :columns="columns"
        row-key="id"
        :loading="loading"
        flat
        bordered
        class="no-border-radius"
        no-data-label="Sin temporadas registradas"
        :pagination="{ rowsPerPage: 0 }"
        hide-pagination
      >
        <template v-slot:body-cell-multiplier="props">
          <q-td :props="props">
            <q-badge color="grey-2" text-color="grey-9" class="text-weight-bold">
              {{ props.row.multiplier }}x
            </q-badge>
          </q-td>
        </template>

        <template v-slot:body-cell-fixed_price="props">
          <q-td :props="props">
            {{ props.row.fixed_price > 0 ? formatCOP(props.row.fixed_price) : '—' }}
          </q-td>
        </template>

        <template v-slot:body-cell-status="props">
          <q-td :props="props">
            <q-badge :color="props.row.is_active ? 'primary' : 'grey-7'" :outline="!props.row.is_active" class="q-px-sm">
              {{ props.row.is_active ? 'Activa' : 'Inactiva' }}
            </q-badge>
          </q-td>
        </template>

        <template v-slot:body-cell-actions="props">
          <q-td :props="props" class="text-right q-gutter-x-sm">
            <q-btn flat round color="primary" icon="edit" size="sm" @click="openEdit(props.row)" data-testid="edit-season-btn" />
            <q-btn flat round color="negative" icon="delete" size="sm" @click="handleDelete(props.row.id)" data-testid="delete-season-btn" />
          </q-td>
        </template>
      </q-table>
    </q-card>

    <!-- Create/Edit Dialog -->
    <q-dialog v-model="showDialog" persistent>
      <q-card style="min-width: 400px; max-width: 500px;" class="rounded-borders" data-testid="season-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 font-bold">{{ dialogMode === 'create' ? 'Nueva Temporada' : 'Editar Temporada' }}</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-gutter-y-md">
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Nombre *</div>
            <q-input v-model="form.name" outlined dense data-testid="season-name-input" />
          </div>
          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <div class="text-caption text-weight-bold q-mb-xs">Fecha Inicio *</div>
              <q-input v-model="form.start_date" type="date" outlined dense data-testid="season-start-input" />
            </div>
            <div class="col-6">
              <div class="text-caption text-weight-bold q-mb-xs">Fecha Fin *</div>
              <q-input v-model="form.end_date" type="date" outlined dense data-testid="season-end-input" />
            </div>
          </div>
          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <div class="text-caption text-weight-bold q-mb-xs">Multiplicador</div>
              <q-input v-model.number="form.multiplier" type="number" step="0.1" outlined dense data-testid="season-multiplier-input" />
            </div>
            <div class="col-6">
              <div class="text-caption text-weight-bold q-mb-xs">Precio Fijo (COP)</div>
              <q-input v-model.number="form.fixed_price" type="number" outlined dense />
            </div>
          </div>
          <div class="row items-center q-gutter-x-md">
            <q-toggle v-model="form.is_active" color="primary" data-testid="season-active-toggle" />
            <div class="text-caption text-weight-bold">Temporada activa</div>
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
          <q-btn unelevated label="Guardar" color="primary" rounded class="q-px-lg" @click="handleSave" no-caps data-testid="save-season-btn" />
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

const seasons = ref([])
const loading = ref(true)

const showDialog = ref(false)
const dialogMode = ref('create')
const selectedId = ref(null)
const form = ref({
  name: '',
  start_date: '',
  end_date: '',
  multiplier: 1.0,
  fixed_price: 0,
  is_active: true
})

const columns = [
  { name: 'name', align: 'left', label: 'Nombre', field: 'name', sortable: true },
  { name: 'start_date', align: 'left', label: 'Fecha Inicio', field: 'start_date', sortable: true },
  { name: 'end_date', align: 'left', label: 'Fecha Fin', field: 'end_date', sortable: true },
  { name: 'multiplier', align: 'left', label: 'Multiplicador', field: 'multiplier' },
  { name: 'fixed_price', align: 'left', label: 'Precio Fijo', field: 'fixed_price' },
  { name: 'status', align: 'left', label: 'Estado', field: 'is_active' },
  { name: 'actions', align: 'right', label: 'Acciones' },
]

async function fetchData () {
  loading.value = true
  try {
    const response = await api.get('/seasons')
    seasons.value = response.data
  } catch (err) {
    console.error('Error fetching seasons', err)
  } finally {
    loading.value = false
  }
}

function openCreate () {
  dialogMode.value = 'create'
  form.value = { name: '', start_date: '', end_date: '', multiplier: 1.0, fixed_price: 0, is_active: true }
  showDialog.value = true
}

function openEdit (item) {
  dialogMode.value = 'edit'
  selectedId.value = item.id
  form.value = {
    name: item.name,
    start_date: item.start_date,
    end_date: item.end_date,
    multiplier: item.multiplier,
    fixed_price: item.fixed_price,
    is_active: !!item.is_active
  }
  showDialog.value = true
}

async function handleSave () {
  if (!form.value.name || !form.value.start_date || !form.value.end_date) {
    $q.notify({ type: 'negative', message: 'Complete los campos obligatorios' })
    return
  }
  
  try {
    if (dialogMode.value === 'create') {
      await api.post('/seasons', form.value)
      $q.notify({ type: 'positive', message: 'Temporada creada' })
    } else {
      await api.put(`/seasons/${selectedId.value}`, form.value)
      $q.notify({ type: 'positive', message: 'Temporada actualizada' })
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
    message: '¿Estás seguro de eliminar esta temporada?',
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await api.delete(`/seasons/${id}`)
      $q.notify({ type: 'positive', message: 'Temporada eliminada' })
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
