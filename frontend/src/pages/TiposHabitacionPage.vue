<template>
  <q-page class="q-pa-md lg:q-pa-xl" data-testid="tipos-habitacion-page">
    <!-- Header -->
    <div class="row items-center justify-between q-mb-lg gap-md">
      <div>
        <div class="text-h4 font-bold tracking-tight">Tipos de Habitación</div>
        <div class="text-subtitle2 text-grey-7 q-mt-xs">{{ types.length }} tipos registrados</div>
      </div>
      <q-btn
        color="primary"
        icon="add"
        label="Nuevo Tipo"
        no-caps
        rounded
        unelevated
        @click="openCreate"
        data-testid="create-type-btn"
      />
    </div>

    <!-- Table -->
    <q-card flat bordered class="rounded-borders shadow-1 overflow-hidden">
      <q-table
        :rows="types"
        :columns="columns"
        row-key="id"
        :loading="loading"
        flat
        bordered
        class="no-border-radius"
        no-data-label="Sin tipos registrados"
        :pagination="{ rowsPerPage: 0 }"
        hide-pagination
      >
        <template v-slot:body-cell-name="props">
          <q-td :props="props">
            <div class="text-weight-bold">{{ props.row.name }}</div>
            <div class="text-caption text-grey-7 ellipsis" style="max-width: 300px;">{{ props.row.description }}</div>
          </q-td>
        </template>

        <template v-slot:body-cell-amenities="props">
          <q-td :props="props">
            <div class="row q-gutter-xs">
              <q-badge v-for="a in props.row.amenities?.slice(0, 3)" :key="a.id" outline color="primary" class="text-caption" style="font-size: 10px">
                {{ a.name }}
              </q-badge>
              <q-badge v-if="props.row.amenities?.length > 3" outline color="grey-7" class="text-caption" style="font-size: 10px">
                +{{ props.row.amenities.length - 3 }}
              </q-badge>
            </div>
          </q-td>
        </template>

        <template v-slot:body-cell-actions="props">
          <q-td :props="props" class="text-right q-gutter-x-sm">
            <q-btn flat round color="primary" icon="auto_awesome" size="sm" @click="openAmenityConfig(props.row)" data-testid="config-amenities-btn">
              <q-tooltip>Configurar Amenities</q-tooltip>
            </q-btn>
            <q-btn flat round color="primary" icon="edit" size="sm" @click="openEdit(props.row)" data-testid="edit-type-btn" />
            <q-btn flat round color="negative" icon="delete" size="sm" @click="handleDelete(props.row.id)" data-testid="delete-type-btn" />
          </q-td>
        </template>
      </q-table>
    </q-card>

    <!-- Create/Edit Dialog -->
    <q-dialog v-model="showDialog" persistent>
      <q-card style="min-width: 400px; max-width: 500px;" class="rounded-borders" data-testid="type-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 font-bold">{{ dialogMode === 'create' ? 'Nuevo Tipo' : 'Editar Tipo' }}</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-gutter-y-md">
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Nombre *</div>
            <q-input v-model="form.name" outlined dense data-testid="type-name-input" />
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Descripción</div>
            <q-input v-model="form.description" type="textarea" outlined dense data-testid="type-desc-input" rows="3" />
          </div>
          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <div class="text-caption text-weight-bold q-mb-xs">Capacidad Base</div>
              <q-input v-model.number="form.base_capacity" type="number" outlined dense />
            </div>
            <div class="col-6">
               <div class="text-caption text-weight-bold q-mb-xs">URL Imagen</div>
               <q-input v-model="form.image_url" outlined dense placeholder="https://..." />
            </div>
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
          <q-btn unelevated label="Guardar" color="primary" rounded class="q-px-lg" @click="handleSave" no-caps data-testid="save-type-btn" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Amenities Template Dialog -->
    <q-dialog v-model="showAmenityDialog" persistent>
      <q-card style="min-width: 400px; max-width: 600px;" class="rounded-borders" data-testid="amenity-template-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div>
            <div class="text-h6 font-bold">Amenities - {{ selectedType?.name }}</div>
            <div class="text-caption text-grey-7">Seleccione los amenities predeterminados para este tipo de habitación</div>
          </div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-mt-md">
          <q-scroll-area style="height: 300px;">
            <div class="row q-col-gutter-sm">
              <div v-for="am in allAmenities" :key="am.id" class="col-12 col-sm-6">
                <q-item tag="label" class="rounded-borders border-grey-2 border q-pa-sm" style="border-width: 1px; border-style: solid;">
                  <q-item-section avatar>
                    <q-checkbox v-model="selectedAmenityIds" :val="am.id" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>{{ am.name }}</q-item-label>
                  </q-item-section>
                </q-item>
              </div>
            </div>
          </q-scroll-area>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
          <q-btn unelevated label="Guardar Plantilla" color="primary" rounded class="q-px-lg" @click="saveTypeAmenities" no-caps data-testid="save-template-btn" />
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

const types = ref([])
const allAmenities = ref([])
const loading = ref(true)

const showDialog = ref(false)
const dialogMode = ref('create')
const selectedTypeId = ref(null)
const form = ref({
  name: '',
  description: '',
  base_capacity: 2,
  image_url: ''
})

const showAmenityDialog = ref(false)
const selectedType = ref(null)
const selectedAmenityIds = ref([])

const columns = [
  { name: 'name', align: 'left', label: 'Nombre', field: 'name' },
  { name: 'base_capacity', align: 'left', label: 'Capacidad', field: 'base_capacity', format: v => `${v} personas` },
  { name: 'amenities', align: 'left', label: 'Amenities', field: 'amenities' },
  { name: 'actions', align: 'right', label: 'Acciones' },
]

async function fetchData () {
  loading.value = true
  try {
    const [tr, ar] = await Promise.all([
      api.get('/room-types'),
      api.get('/amenities')
    ])
    types.value = tr.data
    allAmenities.value = ar.data
  } catch (err) {
    console.error('Error fetching data', err)
  } finally {
    loading.value = false
  }
}

function openCreate () {
  dialogMode.value = 'create'
  form.value = { name: '', description: '', base_capacity: 2, image_url: '' }
  showDialog.value = true
}

function openEdit (type) {
  dialogMode.value = 'edit'
  selectedTypeId.value = type.id
  form.value = {
    name: type.name,
    description: type.description,
    base_capacity: type.base_capacity,
    image_url: type.image_url || ''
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
      await api.post('/room-types', form.value)
      $q.notify({ type: 'positive', message: 'Tipo creado' })
    } else {
      await api.put(`/room-types/${selectedTypeId.value}`, form.value)
      $q.notify({ type: 'positive', message: 'Tipo actualizado' })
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
    message: '¿Estás seguro de eliminar este tipo?',
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await api.delete(`/room-types/${id}`)
      $q.notify({ type: 'positive', message: 'Tipo eliminado' })
      fetchData()
    } catch (err) {
      $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error' })
    }
  })
}

async function openAmenityConfig (type) {
  selectedType.value = type
  try {
    const { data } = await api.get(`/room-types/${type.id}/amenities`)
    selectedAmenityIds.value = data // Array of IDs
    showAmenityDialog.value = true
  } catch {
    selectedAmenityIds.value = []
    showAmenityDialog.value = true
  }
}

async function saveTypeAmenities () {
  try {
    await api.put(`/room-types/${selectedType.value.id}/amenities`, {
      amenity_ids: selectedAmenityIds.value
    })
    $q.notify({ type: 'positive', message: 'Plantilla de amenities actualizada' })
    showAmenityDialog.value = false
    fetchData()
  } catch {
    $q.notify({ type: 'negative', message: 'Error al guardar' })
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

.border-grey-2 { border-color: #e5e7eb; }
</style>
