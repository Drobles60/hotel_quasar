<template>
  <q-page class="q-pa-md lg:q-pa-xl" data-testid="productos-page">
    <!-- Header -->
    <div class="row items-center justify-between q-mb-lg gap-md">
      <div>
        <div class="text-h4 font-bold tracking-tight">Productos y Servicios</div>
        <div class="text-subtitle2 text-grey-7 q-mt-xs">{{ products.length }} productos en catálogo</div>
      </div>
      <q-btn
        color="primary"
        icon="add"
        label="Nuevo Producto"
        no-caps
        rounded
        unelevated
        @click="openCreate"
        data-testid="create-product-btn"
      />
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-center py-20">
      <q-spinner-dots color="primary" size="40px" />
    </div>

    <!-- Grouped Products -->
    <div v-else class="space-y-8">
      <div v-for="cat in categories" :key="cat.value">
        <template v-if="groupedProducts[cat.value]?.length > 0">
          <q-card flat bordered class="rounded-borders shadow-1 overflow-hidden">
            <q-card-section class="bg-grey-2 q-pa-md border-b">
              <div class="row items-center gap-sm">
                <q-icon :name="cat.icon" color="primary" size="24px" />
                <div class="text-h6 font-bold">{{ cat.label }}</div>
                <q-badge outline color="primary" class="q-ml-sm q-px-sm">
                  {{ groupedProducts[cat.value]?.length }}
                </q-badge>
              </div>
            </q-card-section>

            <q-table
              :rows="groupedProducts[cat.value]"
              :columns="columns"
              row-key="id"
              flat
              class="no-border-radius"
              hide-pagination
              :pagination="{ rowsPerPage: 0 }"
            >
              <template v-slot:body="props">
                <q-tr :props="props" :class="!props.row.is_active ? 'opacity-50 grayscale' : ''" :data-testid="`product-row-${props.row.id}`">
                  <q-td key="name" :props="props">
                    <div class="text-weight-bold">{{ props.row.name }}</div>
                  </q-td>
                  <q-td key="description" :props="props">
                    <div class="text-caption text-grey-7 ellipsis" style="max-width: 250px;">{{ props.row.description }}</div>
                  </q-td>
                  <q-td key="price" :props="props">
                    <div class="text-weight-bold text-primary">{{ formatCOP(props.row.price) }}</div>
                  </q-td>
                  <q-td key="status" :props="props">
                    <q-badge :color="props.row.is_active ? 'primary' : 'grey-7'" :outline="!props.row.is_active" class="q-px-sm">
                      {{ props.row.is_active ? 'Activo' : 'Inactivo' }}
                    </q-badge>
                  </q-td>
                  <q-td key="actions" :props="props" class="text-right q-gutter-x-sm">
                    <q-btn flat round color="primary" icon="edit" size="sm" @click="openEdit(props.row)" />
                    <q-btn flat round color="negative" icon="delete" size="sm" @click="handleDelete(props.row.id)" />
                  </q-td>
                </q-tr>
              </template>
            </q-table>
          </q-card>
        </template>
      </div>
    </div>

    <!-- Create/Edit Dialog -->
    <q-dialog v-model="showDialog" persistent>
      <q-card style="min-width: 400px; max-width: 500px;" class="rounded-borders" data-testid="product-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 font-bold">{{ dialogMode === 'create' ? 'Nuevo Producto' : 'Editar Producto' }}</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-gutter-y-md">
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Nombre *</div>
            <q-input v-model="form.name" outlined dense data-testid="product-name-input" />
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Categoría</div>
            <q-select
              v-model="form.category"
              :options="categories"
              option-label="label"
              option-value="value"
              emit-value
              map-options
              outlined
              dense
            />
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Precio (COP) *</div>
            <q-input v-model.number="form.price" type="number" outlined dense data-testid="product-price-input" />
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Descripción</div>
            <q-input v-model="form.description" type="textarea" outlined dense rows="2" />
          </div>
          <div class="row items-center q-gutter-x-md">
            <q-toggle v-model="form.is_active" color="primary" data-testid="product-active-toggle" />
            <div class="text-caption text-weight-bold">Producto activo</div>
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
          <q-btn unelevated label="Guardar" color="primary" rounded class="q-px-lg" @click="handleSave" no-caps data-testid="save-product-btn" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'
import { formatCOP } from 'src/utils/format'

const $q = useQuasar()

const products = ref([])
const loading = ref(true)

const showDialog = ref(false)
const dialogMode = ref('create')
const selectedId = ref(null)
const form = ref({
  name: '',
  category: 'minibar',
  price: 0,
  description: '',
  is_active: true
})

const categories = [
  { value: 'minibar', label: 'Minibar', icon: 'coffee' },
  { value: 'restaurante', label: 'Restaurante', icon: 'restaurant' },
  { value: 'lavanderia', label: 'Lavandería', icon: 'local_laundry_service' },
  { value: 'room_service', label: 'Room Service', icon: 'room_service' },
  { value: 'otros', label: 'Otros', icon: 'more_horiz' },
]

const columns = [
  { name: 'name', align: 'left', label: 'Nombre', field: 'name', sortable: true },
  { name: 'description', align: 'left', label: 'Descripción', field: 'description' },
  { name: 'price', align: 'left', label: 'Precio', field: 'price', sortable: true },
  { name: 'status', align: 'left', label: 'Estado', field: 'is_active' },
  { name: 'actions', align: 'right', label: 'Acciones' },
]

async function fetchData () {
  loading.value = true
  try {
    const response = await api.get('/products?active_only=false')
    products.value = response.data
  } catch (err) {
    console.error('Error fetching products', err)
  } finally {
    loading.value = false
  }
}

const groupedProducts = computed(() => {
  return products.value.reduce((acc, p) => {
    if (!acc[p.category]) acc[p.category] = []
    acc[p.category].push(p)
    return acc
  }, {})
})

function openCreate () {
  dialogMode.value = 'create'
  form.value = { name: '', category: 'minibar', price: 0, description: '', is_active: true }
  showDialog.value = true
}

function openEdit (p) {
  dialogMode.value = 'edit'
  selectedId.value = p.id
  form.value = {
    name: p.name,
    category: p.category,
    price: p.price,
    description: p.description || '',
    is_active: !!p.is_active
  }
  showDialog.value = true
}

async function handleSave () {
  if (!form.value.name || form.value.price === null) {
    $q.notify({ type: 'negative', message: 'Complete nombre y precio' })
    return
  }
  
  try {
    if (dialogMode.value === 'create') {
      await api.post('/products', form.value)
      $q.notify({ type: 'positive', message: 'Producto creado' })
    } else {
      await api.put(`/products/${selectedId.value}`, form.value)
      $q.notify({ type: 'positive', message: 'Producto actualizado' })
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
    message: '¿Estás seguro de eliminar este producto?',
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await api.delete(`/products/${id}`)
      $q.notify({ type: 'positive', message: 'Producto eliminado' })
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

.border-b {
  border-bottom: 1px solid #e5e7eb;
}

.grayscale {
  filter: grayscale(1);
}

.space-y-8 > * + * {
  margin-top: 2rem;
}
</style>
