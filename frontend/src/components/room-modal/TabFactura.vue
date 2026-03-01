<template>
  <div class="q-gutter-y-md animate-fade-in" data-testid="tab-factura">
    <div v-if="loading" class="flex flex-center q-py-xl">
      <q-spinner-dots color="primary" size="40px" />
    </div>

    <div v-else-if="!room.current_reservation" class="text-center q-py-xl bg-grey-2 rounded-borders">
      <q-icon name="receipt_long" color="grey-4" size="64px" class="q-mb-md" />
      <div class="text-grey-7">No hay reserva activa para facturar</div>
    </div>

    <div v-else-if="!invoice" class="text-center q-py-xl bg-grey-2 rounded-borders">
      <q-icon name="error_outline" color="grey-4" size="64px" class="q-mb-md" />
      <div class="text-grey-7">Error cargando factura</div>
    </div>

    <div v-else class="q-gutter-y-md">
      <div class="row items-center justify-between">
        <div class="text-weight-bold text-subtitle1">Factura #{{ invoice.id?.slice(0, 8).toUpperCase() }}</div>
        <q-badge :color="invoiceStatus[invoice.status]?.color || 'grey'" class="text-weight-bold q-px-md">
          {{ invoiceStatus[invoice.status]?.label || invoice.status }}
        </q-badge>
      </div>

      <div class="bg-grey-2 rounded-borders q-pa-sm q-gutter-y-xs">
        <div v-for="(item, i) in invoice.line_items" :key="i" class="row items-center justify-between q-pa-sm rounded-borders hover-grey">
          <div class="row items-center no-wrap col">
            <q-badge color="grey-4" text-color="grey-8" class="q-mr-sm">{{ item.quantity }}x</q-badge>
            <div class="text-caption ellipsis">{{ item.description }}</div>
          </div>
          <div class="text-weight-bold text-caption shrink-0 q-ml-sm">{{ formatCOP(item.total) }}</div>
        </div>
      </div>

      <div class="q-gutter-y-sm text-caption">
        <div class="row justify-between">
          <span class="text-grey-7">Alojamiento</span>
          <span>{{ formatCOP(invoice.room_subtotal) }}</span>
        </div>
        <div v-if="(invoice.consumptions_subtotal || 0) > 0" class="row justify-between">
          <span class="text-grey-7">Consumos</span>
          <span>{{ formatCOP(invoice.consumptions_subtotal) }}</span>
        </div>
        <div class="row justify-between">
          <span class="text-grey-7">Subtotal</span>
          <span>{{ formatCOP(invoice.subtotal) }}</span>
        </div>
        <div class="row justify-between">
          <span class="text-grey-7">IVA ({{ invoice.tax_rate }}%)</span>
          <span>{{ formatCOP(invoice.tax_amount) }}</span>
        </div>
        <div v-if="invoice.discount > 0" class="row justify-between text-emerald-9">
          <span>Descuento</span>
          <span>-{{ formatCOP(invoice.discount) }}</span>
        </div>
        
        <q-separator />
        
        <div class="row justify-between text-weight-bold text-subtitle1">
          <span>Total</span>
          <span class="text-primary">{{ formatCOP(invoice.total) }}</span>
        </div>
        <div class="row justify-between text-weight-medium">
          <span class="text-grey-7">Pagado</span>
          <span class="text-emerald-8">{{ formatCOP(invoice.paid) }}</span>
        </div>
        <div class="row justify-between text-weight-bold">
          <span>Saldo</span>
          <span :class="invoice.balance > 0 ? 'text-negative' : 'text-emerald-8'">{{ formatCOP(invoice.balance) }}</span>
        </div>
      </div>

      <q-btn
        color="primary"
        class="full-width rounded-borders q-mt-md"
        label="Ver Factura Completa"
        icon="receipt"
        unelevated
        no-caps
        @click="$router.push(`/facturacion/${room.current_reservation.id}`)"
        data-testid="go-full-invoice-btn"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { api } from 'boot/axios'
import { formatCOP } from 'src/utils/format'

const props = defineProps({
  room: { type: Object, required: true }
})

const invoice = ref(null)
const loading = ref(true)

const invoiceStatus = {
  pendiente: { label: 'Pendiente', color: 'orange' },
  parcial: { label: 'Parcial', color: 'blue' },
  pagado: { label: 'Pagado', color: 'emerald-5' },
}

async function fetchData () {
  const resId = props.room.current_reservation?.id
  if (!resId) {
    loading.value = false
    return
  }
  
  loading.value = true
  try {
    const response = await api.get(`/invoices/${resId}`)
    invoice.value = response.data
  } catch (err) {
    console.error('Error fetching invoice data', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})

watch(() => props.room, fetchData, { deep: true })
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}

.bg-emerald-5 { background-color: #10b981; }
.text-emerald-8 { color: #059669; }
.text-emerald-9 { color: #064e3b; }

.hover-grey:hover {
  background-color: #f3f4f6;
}
</style>
