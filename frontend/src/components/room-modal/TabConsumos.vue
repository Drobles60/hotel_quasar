<template>
  <div class="q-gutter-y-md" data-testid="tab-consumos">
    <!-- Add consumption -->
    <div class="q-pa-md rounded-borders border-grey-2 border scroll-area" style="border-width: 1px; border-style: solid;">
      <div class="row items-center q-gutter-x-sm q-mb-md">
        <q-icon name="add_shopping_cart" color="primary" size="20px" />
        <span class="text-weight-bold">Agregar Consumo</span>
      </div>
      
      <div class="q-gutter-y-md">
        <q-select
          v-model="selectedProduct"
          :options="groupedProducts"
          option-label="name"
          option-value="id"
          emit-value
          map-options
          outlined
          dense
          placeholder="Seleccionar producto..."
          data-testid="product-select"
        >
          <template v-slot:option="scope">
            <q-item v-bind="scope.itemProps" v-if="!scope.opt.category_header">
              <q-item-section>
                <q-item-label>{{ scope.opt.name }}</q-item-label>
                <q-item-label caption>{{ formatCOP(scope.opt.price) }}</q-item-label>
              </q-item-section>
            </q-item>
            <q-item-label v-else header class="text-weight-bold text-uppercase text-grey-7" style="font-size: 10px">
              {{ scope.opt.label }}
            </q-item-label>
          </template>
        </q-select>
        
        <div class="row q-col-gutter-sm items-end">
          <div class="col-4">
            <div class="text-caption text-weight-bold q-mb-xs">Cant.</div>
            <q-input v-model.number="qty" type="number" min="1" outlined dense data-testid="consumption-qty" />
          </div>
          <div class="col-8">
            <q-btn 
              color="primary" 
              class="full-width rounded-borders q-py-sm" 
              label="Agregar" 
              icon="shopping_cart" 
              unelevated 
              no-caps 
              @click="handleAdd"
              data-testid="add-consumption-btn"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Consumptions list -->
    <div>
      <div class="row items-center justify-between q-mb-sm">
        <span class="text-weight-bold text-subtitle2">Consumos Registrados</span>
        <q-badge outline color="primary" class="q-px-md q-py-xs text-weight-bold">
          {{ formatCOP(total) }}
        </q-badge>
      </div>
      
      <div v-if="loading" class="row justify-center q-py-md">
        <q-spinner-dots color="primary" size="24px" />
      </div>
      
      <div v-else-if="consumptions.length === 0" class="text-center q-py-xl bg-grey-2 rounded-borders">
        <q-icon name="shopping_cart" color="grey-4" size="48px" class="q-mb-sm" />
        <div class="text-caption text-grey-7">Sin consumos registrados</div>
      </div>
      
      <q-list separator v-else class="q-gutter-y-sm">
        <q-item v-for="c in consumptions" :key="c.id" class="rounded-borders bg-grey-2 q-pa-sm hover-grey" data-testid="consumption-item">
          <q-item-section avatar>
            <q-avatar color="grey-4" text-color="grey-7" icon="package" size="36px" font-size="20px" />
          </q-item-section>
          
          <q-item-section>
            <q-item-label class="text-weight-medium text-caption">{{ c.product_name }}</q-item-label>
            <q-item-label caption style="font-size: 10px">
              {{ c.quantity }} x {{ formatCOP(c.unit_price) }} · {{ formatTime(c.created_at) }}
            </q-item-label>
          </q-item-section>
          
          <q-item-section side>
            <div class="row items-center q-gutter-x-sm">
              <span class="text-weight-bold text-caption">{{ formatCOP(c.total) }}</span>
              <q-btn flat round color="negative" icon="delete" size="sm" @click="handleDelete(c.id)" />
            </div>
          </q-item-section>
        </q-item>
      </q-list>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'
import { formatCOP } from 'src/utils/format'

const props = defineProps({
  room: { type: Object, required: true }
})

const $q = useQuasar()

const consumptions = ref([])
const total = ref(0)
const products = ref([])
const selectedProduct = ref(null)
const qty = ref(1)
const loading = ref(true)

async function fetchData () {
  loading.value = true
  try {
    const [cr, pr] = await Promise.all([
      api.get(`/rooms/${props.room.id}/consumptions`),
      api.get('/products?active_only=true')
    ])
    consumptions.value = cr.data.items
    total.value = cr.data.total
    products.value = pr.data
  } catch (err) {
    console.error('Error fetching consumption data', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})

const groupedProducts = computed(() => {
  const grouped = products.value.reduce((acc, p) => {
    if (!acc[p.category]) acc[p.category] = []
    acc[p.category].push(p)
    return acc
  }, {})
  
  const options = []
  Object.entries(grouped).forEach(([cat, prods]) => {
    options.push({ category_header: true, label: cat })
    prods.forEach(p => {
      options.push(p)
    })
  })
  return options
})

async function handleAdd () {
  if (!selectedProduct.value) {
    $q.notify({ type: 'negative', message: 'Seleccione un producto' })
    return
  }
  
  const product = products.value.find(p => p.id === selectedProduct.value)
  if (!product) return
  
  try {
    await api.post(`/rooms/${props.room.id}/consumptions`, {
      product_id: product.id,
      product_name: product.name,
      quantity: qty.value,
      unit_price: product.price
    })
    $q.notify({ type: 'positive', message: `${product.name} agregado` })
    selectedProduct.value = null
    qty.value = 1
    fetchData()
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error' })
  }
}

async function handleDelete (id) {
  try {
    await api.delete(`/rooms/${props.room.id}/consumptions/${id}`)
    $q.notify({ type: 'positive', message: 'Consumo eliminado' })
    fetchData()
  } catch {
    $q.notify({ type: 'negative', message: 'Error al eliminar consumo' })
  }
}

function formatTime (dateStr) {
  return new Date(dateStr).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
}
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}

.border-grey-2 { border-color: #e5e7eb; }

.hover-grey:hover {
  background-color: #f3f4f6;
}
</style>
