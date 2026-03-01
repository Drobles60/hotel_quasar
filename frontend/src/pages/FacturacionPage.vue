<template>
  <q-page class="q-pa-md lg:q-pa-xl" data-testid="facturacion-page">
    <!-- Header -->
    <div v-if="invoice" class="row items-center justify-between q-mb-lg gap-md">
      <div class="row items-center gap-md">
        <q-btn flat round icon="arrow_back" to="/reservas" color="grey-7" />
        <div>
          <div class="text-h4 font-bold tracking-tight">Facturación</div>
          <div class="text-subtitle2 text-grey-7 q-mt-xs">Factura #{{ invoice.id?.slice(0, 8).toUpperCase() }}</div>
        </div>
      </div>
      <div class="row items-center gap-md">
        <q-badge :color="invoiceStatusStyle.color" :class="invoiceStatusStyle.class" class="text-subtitle2 q-px-md q-py-sm rounded-borders">
          {{ invoiceStatusLabel }}
        </q-badge>
        <q-btn
          outline
          color="primary"
          icon="download"
          :label="downloading ? 'Descargando...' : 'Exportar PDF'"
          :loading="downloading"
          no-caps
          rounded
          @click="handleDownloadPDF"
          data-testid="download-pdf-btn"
        />
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-center py-20">
      <q-spinner-dots color="primary" size="40px" />
    </div>

    <div v-else-if="invoice" class="row q-col-gutter-lg">
      <!-- Main Invoice - Left -->
      <div class="col-12 col-lg-8 space-y-6">
        <!-- Guest Info Bar -->
        <q-card flat bordered class="bg-grey-1 rounded-borders">
          <q-card-section class="q-pa-md">
            <div class="row q-col-gutter-md text-sm">
              <div class="col-6 col-md-3">
                <div class="text-caption text-grey-7 text-uppercase text-weight-bold q-mb-xs" style="letter-spacing: 0.1em">Huésped</div>
                <div class="text-weight-bold">{{ invoice.reservation?.guest_name }}</div>
              </div>
              <div class="col-6 col-md-3">
                <div class="text-caption text-grey-7 text-uppercase text-weight-bold q-mb-xs" style="letter-spacing: 0.1em">Habitación</div>
                <div class="text-weight-bold">{{ invoice.room ? `No. ${invoice.room.number} (Piso ${invoice.room.floor})` : 'Sin asignar' }}</div>
              </div>
              <div class="col-6 col-md-3">
                <div class="text-caption text-grey-7 text-uppercase text-weight-bold q-mb-xs" style="letter-spacing: 0.1em">Check-in</div>
                <div class="text-weight-bold">{{ invoice.reservation?.check_in }}</div>
              </div>
              <div class="col-6 col-md-3">
                <div class="text-caption text-grey-7 text-uppercase text-weight-bold q-mb-xs" style="letter-spacing: 0.1em">Check-out</div>
                <div class="text-weight-bold">{{ invoice.reservation?.check_out }}</div>
              </div>
            </div>
          </q-card-section>
        </q-card>

        <!-- Line Items -->
        <q-card flat bordered class="rounded-borders shadow-1 overflow-hidden">
          <q-card-section class="row items-center justify-between q-pa-md border-b">
            <div class="row items-center gap-sm">
              <q-icon name="receipt" color="primary" size="24px" />
              <div class="text-h6 font-bold">Detalle de Cargos</div>
            </div>
            <q-btn v-if="!isPaid" outline color="primary" icon="add" label="Agregar Cargo" no-caps rounded size="sm" @click="showChargeDialog = true" data-testid="add-charge-btn" />
          </q-card-section>

          <q-card-section class="q-pa-none">
            <!-- Table Header -->
            <div class="row q-pa-sm bg-grey-2 text-caption text-grey-7 text-weight-bold text-uppercase" style="letter-spacing: 0.05em">
              <div class="col-5 q-px-sm">Descripción</div>
              <div class="col-2 text-center">Cant.</div>
              <div class="col-2 text-right">Precio</div>
              <div class="col-2 text-right">Total</div>
              <div class="col-1"></div>
            </div>

            <!-- Items -->
            <div class="q-py-sm">
              <!-- Room charges -->
              <div v-for="(item, idx) in roomCharges" :key="`room-${idx}`" class="row items-center q-pa-sm hover-bg-grey-1 transition-colors">
                <div class="col-5 q-px-sm">
                  <div class="row items-center no-wrap gap-md">
                    <q-avatar size="32px" color="primary" text-color="white" icon="bed" rounded />
                    <div class="ellipsis">
                      <div class="text-weight-bold text-sm">{{ item.description }}</div>
                      <div class="text-caption text-grey-7">{{ item.detail }}</div>
                    </div>
                  </div>
                </div>
                <div class="col-2 text-center text-sm">{{ item.quantity }}</div>
                <div class="col-2 text-right text-sm">{{ formatCOP(item.unit_price) }}</div>
                <div class="col-2 text-right text-weight-bold text-sm">{{ formatCOP(item.total) }}</div>
                <div class="col-1"></div>
              </div>

              <!-- Service charges -->
              <div v-for="item in serviceCharges" :key="item.id" class="row items-center q-pa-sm hover-bg-grey-1 transition-colors group">
                <div class="col-5 q-px-sm">
                  <div class="row items-center no-wrap gap-md">
                    <q-avatar size="32px" color="secondary" text-color="white" :icon="getCategoryIcon(item.detail)" rounded />
                    <div class="ellipsis">
                      <div class="text-weight-bold text-sm">{{ item.description }}</div>
                      <div class="text-caption text-grey-7 text-capitalize">{{ getCategoryLabel(item.detail) }}</div>
                    </div>
                  </div>
                </div>
                <div class="col-2 text-center text-sm">{{ item.quantity }}</div>
                <div class="col-2 text-right text-sm">{{ formatCOP(item.unit_price) }}</div>
                <div class="col-2 text-right text-weight-bold text-sm">{{ formatCOP(item.total) }}</div>
                <div class="col-1 text-right">
                  <q-btn v-if="!isPaid" flat round color="negative" icon="delete" size="xs" class="opacity-0 group-hover:opacity-100 transition-opacity" @click="handleRemoveCharge(item.id)" />
                </div>
              </div>

              <div v-if="invoice.line_items?.length === 0" class="text-center q-pa-xl text-grey-7">
                Sin cargos registrados
              </div>
            </div>

            <!-- Totals -->
            <div class="q-pa-lg border-t bg-grey-1">
              <div class="row justify-between text-sm q-mb-xs">
                <span class="text-grey-7">Alojamiento</span>
                <span>{{ formatCOP(invoice.room_subtotal || 0) }}</span>
              </div>
              <div v-if="(invoice.services_subtotal || 0) > 0" class="row justify-between text-sm q-mb-xs">
                <span class="text-grey-7">Servicios y consumos</span>
                <span>{{ formatCOP(invoice.services_subtotal) }}</span>
              </div>
              <div class="row justify-between text-sm q-mb-xs">
                <span class="text-grey-7">Subtotal</span>
                <span class="text-weight-medium">{{ formatCOP(invoice.subtotal) }}</span>
              </div>
              <div v-if="invoice.discount > 0" class="row justify-between text-sm q-mb-xs text-positive">
                <span>Descuento</span>
                <span>-{{ formatCOP(invoice.discount) }}</span>
              </div>
              <div class="row justify-between text-sm q-mb-md">
                <span class="text-grey-7">IVA ({{ invoice.tax_rate }}%)</span>
                <span>{{ formatCOP(invoice.tax_amount) }}</span>
              </div>
              <q-separator q-mb-md />
              <div class="row justify-between items-center">
                <span class="text-h6 font-bold">Total</span>
                <span class="text-h5 font-bold text-primary">{{ formatCOP(invoice.total) }}</span>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- Payment Panel - Right -->
      <div class="col-12 col-lg-4 space-y-6">
        <!-- Payment Summary -->
        <q-card flat bordered class="rounded-borders shadow-1 border-primary-2">
          <q-card-section class="q-pa-md">
            <div class="row items-center gap-sm q-mb-md">
              <q-icon name="account_balance_wallet" color="primary" size="24px" />
              <div class="text-h6 font-bold">Resumen de Pago</div>
            </div>

            <div class="q-gutter-y-sm text-sm">
              <div class="row justify-between"><span>Total factura</span><span class="text-weight-bold">{{ formatCOP(invoice.total) }}</span></div>
              <div class="row justify-between text-positive"><span>Pagado</span><span class="text-weight-bold">{{ formatCOP(invoice.paid) }}</span></div>
              <q-separator />
              <div class="row justify-between items-center">
                <span class="text-weight-bold">Saldo</span>
                <span :class="invoice.balance > 0 ? 'text-negative text-h6' : 'text-positive text-h6'" class="font-bold">
                  {{ formatCOP(invoice.balance) }}
                </span>
              </div>
            </div>

            <!-- Progress bar -->
            <div class="q-mt-md">
              <div class="row justify-between text-caption text-grey-7 q-mb-xs">
                <span>Progreso de pago</span>
                <span>{{ paymentPercentage }}%</span>
              </div>
              <q-linear-progress :value="paymentPercentage / 100" color="positive" rounded class="q-mt-sm" style="height: 10px" />
            </div>

            <!-- Quick Actions -->
            <div v-if="!isPaid && invoice.balance > 0" class="q-mt-xl q-gutter-y-sm">
              <div class="text-caption text-grey-7 text-uppercase text-weight-bold q-mb-xs" style="letter-spacing: 0.1em">Pago Rápido</div>
              <q-btn color="primary" rounded unelevated class="full-width q-py-md" @click="handleQuickPay(100)" data-testid="pay-total-btn">
                <q-icon name="paid" left /> Pagar Total ({{ formatCOP(invoice.balance) }})
              </q-btn>
              <div class="row q-col-gutter-sm">
                <div class="col-6">
                  <q-btn outline color="primary" rounded class="full-width" @click="handleQuickPay(50)">
                    50% ({{ formatCOP(Math.round(invoice.balance * 0.5)) }})
                  </q-btn>
                </div>
                <div class="col-6">
                  <q-btn outline color="primary" rounded class="full-width" @click="handleQuickPay(25)">
                    25% ({{ formatCOP(Math.round(invoice.balance * 0.25)) }})
                  </q-btn>
                </div>
              </div>
              <q-btn outline color="grey-7" rounded class="full-width" @click="openCustomPay" data-testid="custom-pay-btn">
                <q-icon name="credit_card" left /> Otro Monto
              </q-btn>
            </div>

            <q-btn v-if="!isPaid" flat color="grey-7" class="full-width q-mt-sm rounded-borders" @click="showDiscountDialog = true" data-testid="discount-btn">
              <q-icon name="percent" left /> Aplicar Descuento
            </q-btn>

            <div v-if="isPaid" class="text-center q-py-lg">
              <q-avatar size="60px" color="positive-1" text-color="positive" icon="done_all" class="q-mb-md" />
              <div class="text-h6 font-bold text-positive">Pagado Completo</div>
            </div>
          </q-card-section>
        </q-card>

        <!-- Payment History -->
        <q-card flat bordered class="rounded-borders shadow-1">
          <q-card-header class="q-pa-md">
             <div class="text-h6 font-bold">Historial de Pagos</div>
          </q-card-header>
          <q-card-section class="q-pa-none">
            <div v-if="invoice.payments?.length === 0" class="text-center q-pa-lg text-grey-7 text-sm">
              Sin pagos registrados
            </div>
            <q-list separator v-else>
              <q-item v-for="p in invoice.payments" :key="p.id" class="q-py-md" :data-testid="`payment-${p.id}`">
                <q-item-section avatar>
                  <q-avatar :color="getPaymentMethodColor(p.method)" text-color="white" :icon="getPaymentMethodIcon(p.method)" size="36px" />
                </q-item-section>
                <q-item-section>
                  <q-item-label class="text-weight-bold text-capitalize text-sm">{{ p.method }}</q-item-label>
                  <q-item-label caption>{{ formatDate(p.date) }}</q-item-label>
                </q-item-section>
                <q-item-section side>
                  <div class="text-weight-bold text-positive text-sm">{{ formatCOP(p.amount) }}</div>
                </q-item-section>
              </q-item>
            </q-list>
          </q-card-section>
        </q-card>
      </div>
    </div>

    <!-- Add Service Charge Dialog -->
    <q-dialog v-model="showChargeDialog" persistent>
      <q-card style="min-width: 400px; max-width: 500px;" class="rounded-borders" data-testid="charge-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 font-bold">Agregar Cargo</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-gutter-y-md">
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Categoría</div>
            <q-select
              v-model="chargeForm.category"
              :options="serviceCategories"
              option-label="label"
              option-value="value"
              emit-value
              map-options
              outlined
              dense
            />
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Descripción *</div>
            <q-input v-model="chargeForm.description" placeholder="Ej: Botella de agua, Cena buffet..." outlined dense data-testid="charge-description-input" />
          </div>
          <div class="row q-col-gutter-sm">
            <div class="col-6">
              <div class="text-caption text-weight-bold q-mb-xs">Cantidad</div>
              <q-input v-model.number="chargeForm.quantity" type="number" min="1" outlined dense data-testid="charge-qty-input" />
            </div>
            <div class="col-6">
              <div class="text-caption text-weight-bold q-mb-xs">Precio Unitario (COP)</div>
              <q-input v-model.number="chargeForm.unit_price" type="number" outlined dense data-testid="charge-price-input" />
            </div>
          </div>
          <div v-if="chargeForm.unit_price > 0" class="bg-grey-2 rounded-borders q-pa-md text-sm row justify-between items-center">
            <span>Total del cargo:</span>
            <span class="text-weight-bold text-h6">{{ formatCOP(chargeForm.quantity * chargeForm.unit_price) }}</span>
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
          <q-btn unelevated label="Agregar Cargo" color="primary" rounded class="q-px-lg" @click="handleAddCharge" no-caps data-testid="confirm-charge-btn" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Payment Dialog -->
    <q-dialog v-model="showPayDialog" persistent>
      <q-card style="min-width: 400px; max-width: 500px;" class="rounded-borders" data-testid="payment-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 font-bold">Registrar Pago</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-gutter-y-md">
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Método de Pago</div>
            <div class="row q-col-gutter-sm q-mt-xs">
              <div v-for="m in paymentMethods" :key="m.value" class="col-4">
                <q-btn
                  unelevated
                  flat
                  :color="payForm.method === m.value ? 'primary' : 'grey-7'"
                  :class="payForm.method === m.value ? 'bg-primary-1' : 'bg-grey-2'"
                  class="full-width vertical-column q-pa-sm rounded-borders group"
                  @click="payForm.method = m.value"
                  no-caps
                >
                  <q-icon :name="m.icon" size="24px" class="q-mb-xs" />
                  <div class="text-caption text-weight-bold">{{ m.label }}</div>
                </q-btn>
              </div>
            </div>
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs text-center">Monto (COP)</div>
            <q-input
              v-model.number="payForm.amount"
              type="number"
              outlined
              class="text-h5 text-weight-bold text-center-input"
              data-testid="payment-amount-input"
              color="primary"
            />
            <div class="text-caption text-grey-7 text-center q-mt-xs">Saldo pendiente: {{ formatCOP(invoice.balance) }}</div>
          </div>
          <div>
            <div class="text-caption text-weight-bold q-mb-xs">Notas (opcional)</div>
            <q-input v-model="payForm.notes" outlined dense placeholder="Referencia, número de aprobación..." />
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
          <q-btn unelevated :label="`Confirmar Pago de ${formatCOP(payForm.amount)}`" color="primary" rounded class="full-width q-py-md q-mt-sm" @click="handlePayment" no-caps data-testid="confirm-payment-btn" />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Discount Dialog -->
    <q-dialog v-model="showDiscountDialog" persistent>
      <q-card style="min-width: 400px; max-width: 500px;" class="rounded-borders" data-testid="discount-dialog">
        <q-card-section class="row items-center q-pb-none">
          <div class="text-h6 font-bold">Aplicar Descuento</div>
          <q-space />
          <q-btn icon="close" flat round dense v-close-popup />
        </q-card-section>

        <q-card-section class="q-gutter-y-md">
          <div>
            <div class="text-caption text-weight-bold q-mb-xs text-center">Monto del Descuento (COP)</div>
            <q-input
              v-model.number="discountAmount"
              type="number"
              outlined
              class="text-h5 text-weight-bold text-center-input"
              data-testid="discount-amount-input"
            />
          </div>
          <div class="row q-col-gutter-sm">
            <div v-for="pct in [5, 10, 15]" :key="pct" class="col-4">
              <q-btn outline color="primary" rounded class="full-width" @click="discountAmount = Math.round(invoice.subtotal * pct / 100)">
                {{ pct }}%
                <q-tooltip>{{ formatCOP(Math.round(invoice.subtotal * pct / 100)) }}</q-tooltip>
              </q-btn>
            </div>
          </div>
        </q-card-section>

        <q-card-actions align="right" class="q-pa-md">
          <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
          <q-btn unelevated label="Aplicar Descuento" color="primary" rounded class="q-px-lg" @click="handleDiscount" no-caps data-testid="confirm-discount-btn" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'
import { formatCOP } from 'src/utils/format'

const route = useRoute()
const $q = useQuasar()
const reservaId = route.params.reservaId

const invoice = ref(null)
const loading = ref(true)
const downloading = ref(false)

const showPayDialog = ref(false)
const showChargeDialog = ref(false)
const showDiscountDialog = ref(false)

const payForm = ref({ method: 'efectivo', amount: 0, notes: '' })
const chargeForm = ref({ description: '', category: 'minibar', quantity: 1, unit_price: 0 })
const discountAmount = ref(0)

const serviceCategories = [
  { value: 'minibar', label: 'Minibar', icon: 'coffee' },
  { value: 'restaurante', label: 'Restaurante', icon: 'restaurant' },
  { value: 'lavanderia', label: 'Lavandería', icon: 'local_laundry_service' },
  { value: 'servicio_hab', label: 'Servicio a Habitación', icon: 'room_service' },
  { value: 'otro', label: 'Otro', icon: 'shopping_bag' },
]

const paymentMethods = [
  { value: 'efectivo', label: 'Efectivo', icon: 'payments' },
  { value: 'tarjeta', label: 'Tarjeta', icon: 'credit_card' },
  { value: 'transferencia', label: 'Transf.', icon: 'account_balance' },
]

const invoiceStatusMap = {
  pendiente: { label: 'Pendiente', color: 'amber-1', class: 'text-amber-10' },
  parcial: { label: 'Pago Parcial', color: 'blue-1', class: 'text-blue-10' },
  pagado: { label: 'Pagado', color: 'positive-1', class: 'text-positive-10' },
}

const invoiceStatusLabel = computed(() => invoiceStatusMap[invoice.value?.status]?.label || invoice.value?.status)
const invoiceStatusStyle = computed(() => invoiceStatusMap[invoice.value?.status] || { color: 'grey-2', class: 'text-grey-7' })
const isPaid = computed(() => invoice.value?.status === 'pagado')
const roomCharges = computed(() => invoice.value?.line_items?.filter(i => i.type === 'room') || [])
const serviceCharges = computed(() => invoice.value?.line_items?.filter(i => i.type === 'service') || [])
const paymentPercentage = computed(() => {
  if (!invoice.value || invoice.value.total <= 0) return 0
  return Math.min(Math.round((invoice.value.paid / invoice.value.total) * 100), 100)
})

async function fetchInvoice () {
  loading.value = true
  try {
    const response = await api.get(`/invoices/${reservaId}`)
    invoice.value = response.data
    discountAmount.value = invoice.value.discount || 0
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error cargando factura' })
  } finally {
    loading.value = false
  }
}

async function handlePayment () {
  if (!payForm.value.amount || payForm.value.amount <= 0) {
    $q.notify({ type: 'negative', message: 'Ingrese un monto válido' })
    return
  }
  try {
    await api.post('/invoices/payments', { invoice_id: invoice.value.id, ...payForm.value })
    $q.notify({ type: 'positive', message: 'Pago registrado exitosamente' })
    showPayDialog.value = false
    payForm.value = { method: 'efectivo', amount: 0, notes: '' }
    fetchInvoice()
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error' })
  }
}

function handleQuickPay (percentage) {
  const amount = Math.round(invoice.value.balance * percentage / 100)
  payForm.value = { 
    method: 'efectivo', 
    amount, 
    notes: percentage === 100 ? 'Pago total' : `Pago ${percentage}%` 
  }
  showPayDialog.value = true
}

function openCustomPay () {
  payForm.value = { method: 'efectivo', amount: 0, notes: '' }
  showPayDialog.value = true
}

async function handleAddCharge () {
  if (!chargeForm.value.description || !chargeForm.value.unit_price) {
    $q.notify({ type: 'negative', message: 'Complete descripción y precio' })
    return
  }
  try {
    await api.post('/service-charges', { ...chargeForm.value, reservation_id: reservaId })
    $q.notify({ type: 'positive', message: 'Cargo agregado' })
    showChargeDialog.value = false
    chargeForm.value = { description: '', category: 'minibar', quantity: 1, unit_price: 0 }
    fetchInvoice()
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error' })
  }
}

async function handleRemoveCharge (chargeId) {
  $q.dialog({
    title: 'Eliminar cargo',
    message: '¿Estás seguro de eliminar este cargo?',
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await api.delete(`/service-charges/${chargeId}`)
      $q.notify({ type: 'positive', message: 'Cargo eliminado' })
      fetchInvoice()
    } catch {
      $q.notify({ type: 'negative', message: 'Error al eliminar' })
    }
  })
}

async function handleDiscount () {
  try {
    await api.put(`/invoices/${invoice.value.id}`, {
      reservation_id: reservaId,
      subtotal: invoice.value.subtotal,
      tax_rate: invoice.value.tax_rate,
      discount: discountAmount.value,
    })
    $q.notify({ type: 'positive', message: 'Descuento aplicado' })
    showDiscountDialog.value = false
    fetchInvoice()
  } catch {
    $q.notify({ type: 'negative', message: 'Error' })
  }
}

async function handleDownloadPDF () {
  downloading.value = true
  try {
    const response = await api.get(`/invoices/${reservaId}/pdf`, { responseType: 'blob' })
    const url = window.URL.createObjectURL(new Blob([response.data]))
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `factura_${reservaId.slice(0, 8)}.pdf`)
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.URL.revokeObjectURL(url)
    $q.notify({ type: 'positive', message: 'PDF descargado' })
  } catch {
    $q.notify({ type: 'negative', message: 'Error descargando PDF' })
  } finally {
    downloading.value = false
  }
}

function getCategoryIcon (catValue) {
  return serviceCategories.find(c => c.value === catValue)?.icon || 'shopping_bag'
}

function getCategoryLabel (catValue) {
  return serviceCategories.find(c => c.value === catValue)?.label || catValue
}

function getPaymentMethodIcon (method) {
  return paymentMethods.find(m => m.value === method)?.icon || 'paid'
}

function getPaymentMethodColor (method) {
  if (method === 'efectivo') return 'positive'
  if (method === 'tarjeta') return 'blue-7'
  return 'purple-7'
}

function formatDate (dateStr) {
  return new Date(dateStr).toLocaleDateString('es-CO', { 
    day: 'numeric', 
    month: 'short', 
    hour: '2-digit', 
    minute: '2-digit' 
  })
}

onMounted(() => {
  fetchInvoice()
})
</script>

<style lang="scss">
.rounded-borders {
  border-radius: 12px;
}

.border-b {
  border-bottom: 1px solid #e5e7eb;
}

.border-t {
  border-top: 1px solid #e5e7eb;
}

.hover-bg-grey-1:hover {
  background-color: #f8f9fa;
}

.border-primary-2 {
  border: 2px solid rgba(var(--q-primary), 0.1);
}

.text-center-input .q-field__native {
  text-align: center;
}

.group:hover .opacity-0 {
  opacity: 1;
}

// Custom amber colors if not in palette
.text-amber-10 { color: #451a03; }
.bg-amber-1 { background-color: #fef3c7; }

.bg-positive-1 { background-color: #dcfce7; }
.text-positive-10 { color: #064e3b; }

.bg-blue-1 { background-color: #dbeafe; }
.text-blue-10 { color: #1e3a8a; }

.bg-primary-1 { background-color: rgba(var(--q-primary), 0.1); }
</style>
