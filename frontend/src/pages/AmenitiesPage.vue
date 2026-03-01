<template>
  <q-page class="q-pa-md lg:q-pa-xl" data-testid="amenities-page">
    <!-- Header -->
    <div class="row items-center justify-between q-mb-lg gap-md">
      <div>
        <div class="text-h4 font-bold tracking-tight">Amenities</div>
        <div class="text-subtitle2 text-grey-7 q-mt-xs">{{ amenities.length }} amenities registrados</div>
      </div>
      <q-btn
        color="primary"
        icon="add"
        label="Nuevo Amenity"
        no-caps
        rounded
        unelevated
        @click="openCreate"
        data-testid="create-amenity-btn"
      />
    </div>

    <!-- Table -->
    <q-card flat bordered class="rounded-borders shadow-1 overflow-hidden">
      <q-table
        :rows="amenities"
        :columns="columns"
        row-key="id"
        :loading="loading"
        flat
        bordered
        class="no-border-radius"
        no-data-label="Sin amenities registrados"
        :pagination="{ rowsPerPage: 0 }"
        hide-pagination
      >
        <template v-slot:body-cell-category="props">
          <q-td :props="props">
            <q-badge outline color="primary" class="text-capitalize q-px-sm">
              {{ props.row.category }}
            </q-badge>
          </q-td>
        </template>

        <template v-slot:body-cell-actions="props">
          <q-td :props="props" class="text-right q-gutter-x-sm">
            <q-btn flat round color="primary" icon="edit" size="sm" @click="openEdit(props.row)" data-testid="edit-amenity-btn" />
            <q-btn flat round color="negative" icon="delete" size="sm" @click="handleDelete(props.row.id)" data-testid="delete-amenity-btn" />
          </q-td>
        </template>
      </q-table>
    </q-card>

    <!-- Create/Edit Dialog -->
    <q-dialog v-model="showDialog" persistent>
      <q-card style="min-width: 400px; max-width: 500px;" class="rounded-borders" data-testid="amenity-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 font-bold">{{ dialogMode === 'create' ? 'Nuevo Amenity' : 'Editar Amenity' }}</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-gutter-y-md">
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Nombre *</div>
            <q-input v-model="form.name" outlined dense data-testid="amenity-name-input" />
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Categoría</div>
            <q-select
              v-model="form.category"
              :options="categories"
              outlined
              dense
              class="text-capitalize"
            />
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Icono (Material Icon)</div>
            <q-input v-model="form.icon" outlined dense placeholder="wifi, bathtub, star..." />
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Descripción</div>
            <q-input v-model="form.description" outlined dense />
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
          <q-btn unelevated label="Guardar" color="primary" rounded class="q-px-lg" @click="handleSave" no-caps data-testid="save-amenity-btn" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'

const $q = useQuasar()

const amenities = ref([])
const loading = ref(true)
const categories = ['general', 'baño', 'dormitorio', 'entretenimiento', 'confort', 'servicios', 'seguridad', 'vistas']

const showDialog = ref(false)
const dialogMode = ref('create')
const selectedId = ref(null)
const form = ref({
  name: '',
  category: 'general',
  icon: 'star',
  description: ''
})

const columns = [
  { name: 'name', align: 'left', label: 'Nombre', field: 'name', sortable: true },
  { name: 'category', align: 'left', label: 'Categoría', field: 'category', sortable: true },
  { name: 'description', align: 'left', label: 'Descripción', field: 'description' },
  { name: 'actions', align: 'right', label: 'Acciones' },
]

async function fetchData () {
  loading.value = true
  try {
    const response = await api.get('/amenities')
    amenities.value = response.data
  } catch (err) {
    console.error('Error fetching amenities', err)
  } finally {
    loading.value = false
  }
}

function openCreate () {
  dialogMode.value = 'create'
  form.value = { name: '', category: 'general', icon: 'star', description: '' }
  showDialog.value = true
}

function openEdit (item) {
  dialogMode.value = 'edit'
  selectedId.value = item.id
  form.value = {
    name: item.name,
    category: item.category,
    icon: item.icon || 'star',
    description: item.description || ''
  }
  showDialog.value = true
}

async function handleSave () {
  if (!form.value.name) {
    $q.notify({ type: 'negative', message: 'Ingrese un nombre' })
    return
  }
  
  try {
    if (dialogMode.value === 'create') {
      await api.post('/amenities', form.value)
      $q.notify({ type: 'positive', message: 'Amenity creado' })
    } else {
      await api.put(`/amenities/${selectedId.value}`, form.value)
      $q.notify({ type: 'positive', message: 'Amenity actualizado' })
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
    message: '¿Estás seguro de eliminar este amenity?',
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await api.delete(`/amenities/${id}`)
      $q.notify({ type: 'positive', message: 'Amenity eliminado' })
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
