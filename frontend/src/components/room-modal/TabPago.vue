<template>
  <div class="q-gutter-y-md animate-fade-in" data-testid="tab-pago">
    <div v-if="loading" class="flex flex-center q-py-xl">
      <q-spinner-dots color="primary" size="40px" />
    </div>

    <div v-else-if="!room.current_reservation" class="text-center q-py-xl bg-grey-2 rounded-borders">
      <q-icon name="credit_card" color="grey-4" size="64px" class="q-mb-md" />
      <div class="text-grey-7">No hay reserva activa</div>
    </div>

    <div v-else-if="!invoice" class="text-center q-py-xl bg-grey-2 rounded-borders">
      <q-icon name="error_outline" color="grey-4" size="64px" class="q-mb-md" />
      <div class="text-grey-7">Sin factura</div>
    </div>

    <div v-else class="q-gutter-y-md">
      <!-- Balance Card -->
      <div :class="`q-pa-lg rounded-borders text-center ${isPaid ? 'bg-emerald-1 border-emerald-2' : 'bg-grey-2'}`" style="border-width: 1px; border-style: solid;">
        <div class="text-caption text-grey-7 uppercase q-mb-xs">Saldo Pendiente</div>
        <div :class="`text-h3 font-bold ${isPaid ? 'text-emerald-8' : invoice.balance > 0 ? 'text-negative' : 'text-emerald-8'}`">
          {{ formatCOP(invoice.balance) }}
        </div>
        
        <q-linear-progress 
          :value="invoice.total > 0 ? Math.min(invoice.paid / invoice.total, 1) : 0" 
          color="emerald-5" 
          class="q-mt-md rounded-borders"
          style="height: 10px;"
        />
        <div class="text-caption text-grey-7 q-mt-xs">
          {{ formatCOP(invoice.paid) }} de {{ formatCOP(invoice.total) }}
        </div>
      </div>

      <div v-if="!isPaid && invoice.balance > 0" class="q-gutter-y-md">
        <!-- Payment Methods -->
        <div>
          <div class="text-caption text-weight-bold text-grey-7 uppercase q-mb-sm">Método de Pago</div>
          <div class="row q-col-gutter-sm">
            <div v-for="m in methods" :key="m.value" class="col-4">
              <q-btn
                stack
                class="full-width rounded-borders q-py-md"
                :color="method === m.value ? 'primary' : 'grey-2'"
                :text-color="method === m.value ? 'white' : 'grey-9'"
                :unelevated="method === m.value"
                :outline="method !== m.value"
                @click="method = m.value"
                no-caps
                data-testid="pay-method-btn"
              >
                <q-icon :name="m.icon" size="24px" class="q-mb-xs" />
                <div style="font-size: 10px">{{ m.label }}</div>
              </q-btn>
            </div>
          </div>
          <div class="row q-col-gutter-sm q-mt-xs">
            <div v-for="m in extraMethods" :key="m.value" class="col-6">
              <q-btn
                class="full-width rounded-borders"
                :color="method === m.value ? 'primary' : 'grey-2'"
                :text-color="method === m.value ? 'white' : 'grey-9'"
                :unelevated="method === m.value"
                :outline="method !== m.value"
                @click="method = m.value"
                no-caps
                :label="m.label"
              />
            </div>
          </div>
        </div>

        <!-- Quick amounts -->
        <div class="row q-col-gutter-sm">
          <div class="col-4">
            <q-btn outline color="primary" class="full-width rounded-borders" label="Total" no-caps @click="amount = invoice.balance" data-testid="pay-full-btn" />
          </div>
          <div class="col-4">
            <q-btn outline color="primary" class="full-width rounded-borders" label="50%" no-caps @click="amount = Math.round(invoice.balance * 0.5)" />
          </div>
          <div class="col-4">
            <q-btn outline color="primary" class="full-width rounded-borders" label="25%" no-caps @click="amount = Math.round(invoice.balance * 0.25)" />
          </div>
        </div>

        <div>
          <div class="text-caption text-weight-bold q-mb-xs">Monto (COP)</div>
          <q-input 
            v-model.number="amount" 
            type="number" 
            outlined 
            dense 
            input-class="text-center text-h5 font-bold"
            class="q-mb-md"
            data-testid="pay-amount-input"
          />
          
          <q-btn
            color="primary"
            class="full-width rounded-borders q-py-md"
            :label="`Pagar ${formatCOP(amount)}`"
            icon="payments"
            unelevated
            no-caps
            :loading="paying"
            @click="handlePay"
            data-testid="confirm-pay-btn"
          />
        </div>
      </div>

      <div v-if="isPaid" class="text-center q-py-md">
        <div class="flex flex-center q-mb-md">
          <q-avatar color="emerald-1" text-color="emerald-8" size="64px">
            <q-icon name="check_circle" size="40px" />
          </q-avatar>
        </div>
        <div class="text-h6 font-bold text-emerald-8 q-mb-lg">Pago Completo</div>
        
        <q-btn
          color="blue-7"
          class="full-width rounded-borders q-py-md"
          label="Realizar Check-out"
          icon="logout"
          unelevated
          no-caps
          @click="handleCheckout"
          data-testid="checkout-btn"
        />
      </div>

      <!-- Payment History -->
      <div v-if="invoice.payments?.length > 0" class="q-mt-xl">
        <div class="text-caption text-weight-bold text-grey-7 uppercase q-mb-sm">Historial de Pagos</div>
        <q-list separator class="bg-grey-2 rounded-borders">
          <q-item v-for="p in invoice.payments" :key="p.id" class="q-pa-md" data-testid="payment-item">
            <q-item-section>
              <q-item-label class="text-weight-bold text-capitalize">{{ p.method }}</q-item-label>
              <q-item-label caption>{{ formatDateTime(p.date) }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <span class="text-weight-bold text-emerald-8">{{ formatCOP(p.amount) }}</span>
            </q-item-section>
          </q-item>
        </q-list>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'
import { formatCOP } from 'src/utils/format'

const props = defineProps({
  room: { type: Object, required: true }
})

const emit = defineEmits(['update'])
const $q = useQuasar()

const invoice = ref(null)
const loading = ref(true)
const method = ref('efectivo')
const amount = ref(0)
const paying = ref(false)

const methods = [
  { value: 'efectivo', label: 'Efectivo', icon: 'payments' },
  { value: 'tarjeta', label: 'Tarjeta', icon: 'credit_card' },
  { value: 'transferencia', label: 'Transfer.', icon: 'account_balance_wallet' },
]

const extraMethods = [
  { value: 'nequi', label: 'Nequi' },
  { value: 'daviplata', label: 'Daviplata' },
]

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
    amount.value = response.data.balance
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

const isPaid = computed(() => invoice.value?.status === 'pagado')

async function handlePay () {
  if (!amount.value || amount.value <= 0) {
    $q.notify({ type: 'negative', message: 'Ingrese un monto' })
    return
  }
  
  paying.value = true
  try {
    await api.post('/invoices/payments', {
      invoice_id: invoice.value.id,
      method: method.value,
      amount: amount.value,
      notes: ''
    })
    $q.notify({ type: 'positive', message: 'Pago registrado exitosamente' })
    fetchData()
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error' })
  } finally {
    paying.value = false
  }
}

async function handleCheckout () {
  if (invoice.value && invoice.value.balance > 0) {
    $q.notify({ type: 'negative', message: 'Hay saldo pendiente. Complete el pago antes del check-out.' })
    return
  }
  
  try {
    await api.put(`/reservations/${props.room.current_reservation.id}/status`, { status: 'finalizada' })
    $q.notify({ type: 'positive', message: 'Check-out realizado. La habitación está disponible.' })
    emit('update')
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error al realizar check-out' })
  }
}

function formatDateTime (dateStr) {
  return new Date(dateStr).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}

.bg-emerald-1 { background-color: #ecfdf5; }
.border-emerald-2 { border-color: #10b981; }
.text-emerald-8 { color: #059669; }
.bg-emerald-5 { background-color: #10b981; }
</style>
