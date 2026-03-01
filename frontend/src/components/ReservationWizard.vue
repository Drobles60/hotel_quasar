<template>
  <q-dialog :model-value="!!reservation" @update:model-value="$emit('close')" persistent>
    <q-card style="min-width: 400px; max-width: 550px;" class="rounded-borders">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6 font-bold">{{ title }}</div>
        <q-space />
        <q-btn icon="close" flat round dense @click="$emit('close')" />
      </q-card-section>

      <!-- Step indicator -->
      <q-card-section v-if="maxSteps > 1" class="q-py-md">
        <div class="row items-center justify-center q-gutter-x-sm">
          <div v-for="(stepTitle, idx) in currentTitles" :key="idx" class="row items-center no-wrap">
            <div 
              :class="`h-32 w-32 rounded-full flex flex-center text-caption font-bold transition-all ${
                idx + 1 === step ? 'bg-primary text-white' :
                idx + 1 < step ? 'bg-emerald-5 text-white' :
                'bg-grey-3 text-grey-7'
              }`"
              style="width: 32px; height: 32px; font-size: 12px;"
            >
              {{ idx + 1 < step ? '✓' : idx + 1 }}
            </div>
            <div v-if="idx < maxSteps - 1" class="w-20 h-2 bg-grey-3 q-mx-xs" style="width: 20px; height: 2px;" />
          </div>
        </div>
        <div class="text-center q-mt-sm text-caption text-weight-bold text-grey-8">
          {{ currentTitles[step - 1] }}
        </div>
      </q-card-section>

      <q-separator />

      <q-card-section class="q-pa-lg">
        <!-- CONFIRM flow -->
        <div v-if="action === 'confirm'" class="animate-fade-in">
          <div v-if="step === 1" class="q-gutter-y-md">
            <div class="row items-center q-gutter-x-sm q-mb-sm">
              <q-icon name="person" color="primary" size="20px" />
              <span class="text-weight-bold">Datos del Huésped</span>
            </div>
            <div class="row q-col-gutter-sm">
              <div class="col-6">
                <div class="text-caption text-weight-bold q-mb-xs">Nombre *</div>
                <q-input v-model="guest.guest_name" outlined dense data-testid="wizard-guest-name" />
              </div>
              <div class="col-6">
                <div class="text-caption text-weight-bold q-mb-xs">Email</div>
                <q-input v-model="guest.guest_email" outlined dense />
              </div>
            </div>
            <div class="row q-col-gutter-sm">
              <div class="col-6">
                <div class="text-caption text-weight-bold q-mb-xs">Teléfono</div>
                <q-input v-model="guest.guest_phone" outlined dense />
              </div>
              <div class="col-6">
                <div class="row q-col-gutter-xs">
                  <div class="col-4">
                    <div class="text-caption text-weight-bold q-mb-xs">Doc.</div>
                    <q-select v-model="guest.guest_document_type" :options="['CC', 'CE', 'PP']" outlined dense />
                  </div>
                  <div class="col-8">
                    <div class="text-caption text-weight-bold q-mb-xs">Número</div>
                    <q-input v-model="guest.guest_document_number" outlined dense />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div v-if="step === 2" class="q-gutter-y-md">
            <div class="row items-center q-gutter-x-sm q-mb-sm">
              <q-icon name="bed" color="primary" size="20px" />
              <span class="text-weight-bold">Asignar Habitación</span>
            </div>
            <div class="bg-grey-2 q-pa-md rounded-borders text-caption">
              <div>Tipo: <span class="text-weight-bold">{{ reservation.room_type_name }}</span></div>
              <div>Fechas: <span class="text-weight-bold">{{ reservation.check_in }} al {{ reservation.check_out }}</span></div>
            </div>
            <div>
              <div class="text-caption text-weight-bold q-mb-xs">Seleccionar Habitación Disponible</div>
              <q-select
                v-model="roomId"
                :options="availableRooms"
                option-label="label"
                option-value="id"
                emit-value
                map-options
                outlined
                dense
                data-testid="wizard-room-select"
              />
            </div>
          </div>

          <div v-if="step === 3" class="q-gutter-y-md">
            <div class="row items-center q-gutter-x-sm q-mb-sm">
              <q-icon name="fact_check" color="emerald-6" size="20px" />
              <span class="text-weight-bold">Resumen de Confirmación</span>
            </div>
            <div class="bg-emerald-1 q-pa-md rounded-borders q-gutter-y-sm text-caption">
              <div class="row justify-between"><span class="text-grey-7">Huésped</span><span class="text-weight-bold">{{ guest.guest_name }}</span></div>
              <div class="row justify-between"><span class="text-grey-7">Documento</span><span>{{ guest.guest_document_type }} {{ guest.guest_document_number }}</span></div>
              <div class="row justify-between"><span class="text-grey-7">Tipo</span><span>{{ reservation.room_type_name }}</span></div>
              <div class="row justify-between"><span class="text-grey-7">Habitación</span><span class="text-weight-bold">{{ currentRoomNumber }}</span></div>
              <div class="row justify-between"><span class="text-grey-7">Check-in</span><span>{{ reservation.check_in }}</span></div>
              <div class="row justify-between"><span class="text-grey-7">Check-out</span><span>{{ reservation.check_out }}</span></div>
              <q-separator />
              <div class="row justify-between text-weight-bold text-subtitle2"><span>Total</span><span class="text-primary">{{ formatCOP(reservation.total_price) }}</span></div>
            </div>
          </div>
        </div>

        <!-- CHECKIN flow -->
        <div v-if="action === 'checkin'" class="animate-fade-in">
          <div v-if="step === 1" class="q-gutter-y-md">
             <div class="row items-center q-gutter-x-sm q-mb-sm">
              <q-icon name="person" color="primary" size="20px" />
              <span class="text-weight-bold">Verificar Datos del Huésped</span>
            </div>
            <div class="row q-col-gutter-sm">
              <div class="col-6">
                <div class="text-caption text-weight-bold q-mb-xs">Nombre</div>
                <q-input v-model="guest.guest_name" outlined dense />
              </div>
              <div class="col-6">
                <div class="text-caption text-weight-bold q-mb-xs">Email</div>
                <q-input v-model="guest.guest_email" outlined dense />
              </div>
            </div>
            <div class="row q-col-gutter-sm">
              <div class="col-6">
                <div class="text-caption text-weight-bold q-mb-xs">Teléfono</div>
                <q-input v-model="guest.guest_phone" outlined dense />
              </div>
              <div class="col-6">
                <div class="text-caption text-weight-bold q-mb-xs">Documento</div>
                <q-input v-model="guest.guest_document_number" outlined dense />
              </div>
            </div>
          </div>
          
          <div v-if="step === 2" class="q-gutter-y-md">
            <div class="row items-center q-gutter-x-sm q-mb-sm">
              <q-icon name="bed" color="primary" size="20px" />
              <span class="text-weight-bold">Habitación Asignada</span>
            </div>
            <div class="bg-blue-1 q-pa-md rounded-borders q-gutter-y-sm text-caption">
              <div class="row justify-between items-center"><span class="text-grey-7">Habitación</span><span class="text-h4 font-bold">{{ reservation.room_number || '—' }}</span></div>
              <div class="row justify-between"><span class="text-grey-7">Tipo</span><span>{{ reservation.room_type_name }}</span></div>
              <div class="row justify-between"><span class="text-grey-7">Check-in</span><span>{{ reservation.check_in }}</span></div>
              <div class="row justify-between"><span class="text-grey-7">Check-out</span><span>{{ reservation.check_out }}</span></div>
            </div>
            <div v-if="!reservation.room_id" class="q-mt-md">
              <div class="text-caption text-weight-bold q-mb-xs">Asignar Habitación (requerido)</div>
              <q-select
                v-model="roomId"
                :options="availableRooms"
                option-label="label"
                option-value="id"
                emit-value
                map-options
                outlined
                dense
              />
            </div>
          </div>

          <div v-if="step === 3" class="text-center q-gutter-y-md animate-fade-in q-py-lg">
            <q-avatar color="emerald-1" text-color="emerald-6" size="80px">
              <q-icon name="login" size="48px" />
            </q-avatar>
            <div class="text-h5 font-bold">Listo para Check-in</div>
            <p class="text-grey-7">
              <span class="text-weight-bold">{{ guest.guest_name }}</span> será registrado en la habitación <span class="text-weight-bold">{{ currentRoomNumber }}</span>
            </p>
          </div>
        </div>

        <!-- CHECKOUT flow -->
        <div v-if="action === 'checkout'" class="animate-fade-in">
          <div v-if="step === 1" class="q-gutter-y-md">
            <div class="bg-slate-50 border-slate-2 border q-pa-md rounded-borders q-gutter-y-sm text-caption" style="border-width: 1px; border-style: solid;">
              <div class="row justify-between"><span class="text-grey-7">Huésped</span><span class="text-weight-bold">{{ reservation.guest_name }}</span></div>
              <div class="row justify-between"><span class="text-grey-7">Habitación</span><span class="text-weight-bold">{{ reservation.room_number }}</span></div>
              <div class="row justify-between"><span class="text-grey-7">Estadía</span><span>{{ reservation.check_in }} al {{ reservation.check_out }}</span></div>
              <q-separator />
              <div class="row justify-between text-weight-bold text-subtitle2"><span>Total Reserva</span><span>{{ formatCOP(reservation.total_price) }}</span></div>
            </div>
            <p class="text-caption text-grey-7">La habitación será liberada y marcada como disponible (o en limpieza).</p>
            <q-btn
              outline
              color="primary"
              class="full-width rounded-borders"
              label="Ver Factura y Pagos"
              icon="receipt"
              no-caps
              @click="$router.push(`/facturacion/${reservation.id}`)"
              data-testid="go-to-invoice-btn"
            />
          </div>

          <div v-if="step === 2" class="text-center q-gutter-y-md animate-fade-in q-py-lg">
            <q-avatar color="slate-1" text-color="slate-7" size="80px">
              <q-icon name="logout" size="48px" />
            </q-avatar>
            <div class="text-h5 font-bold">Confirmar Check-out</div>
            <p class="text-grey-7">Se registrará la salida de <span class="text-weight-bold">{{ reservation.guest_name }}</span></p>
          </div>
        </div>

        <!-- CANCEL flow -->
        <div v-if="action === 'cancel'" class="text-center q-gutter-y-md animate-fade-in q-py-lg">
          <q-avatar color="red-1" text-color="negative" size="80px">
            <q-icon name="cancel" size="48px" />
          </q-avatar>
          <div class="text-h5 font-bold">Cancelar Reserva</div>
          <p class="text-grey-7">¿Está seguro de cancelar la reserva de <span class="text-weight-bold">{{ reservation.guest_name }}</span>?</p>
          <p class="text-caption text-grey-6">La habitación asignada será liberada (si aplica).</p>
        </div>
      </q-card-section>

      <q-separator />

      <q-card-actions class="q-pa-md">
        <q-btn v-if="step > 1" flat icon="arrow_back" label="Atrás" color="grey-7" @click="step--" no-caps data-testid="wizard-back-btn" />
        <q-space />
        <q-btn flat label="Cancelar" color="grey" @click="$emit('close')" no-caps />
        
        <q-btn 
          v-if="step < maxSteps" 
          color="primary" 
          label="Siguiente" 
          icon-right="arrow_forward" 
          @click="step++" 
          rounded 
          unelevated 
          no-caps 
          data-testid="wizard-next-btn"
        />
        <q-btn 
          v-else 
          :color="action === 'cancel' ? 'negative' : 'primary'" 
          :label="confirmLabel" 
          @click="handleComplete" 
          rounded 
          unelevated 
          no-caps 
          :loading="loading"
          data-testid="wizard-confirm-btn"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'
import { formatCOP } from 'src/utils/format'

const props = defineProps({
  reservation: Object,
  action: String, // 'confirm', 'checkin', 'checkout', 'cancel'
  rooms: { type: Array, default: () => [] }
})

const emit = defineEmits(['close', 'complete'])
const $q = useQuasar()

const step = ref(1)
const loading = ref(false)
const roomId = ref('')
const guest = ref({
  guest_name: '',
  guest_email: '',
  guest_phone: '',
  guest_document_type: 'CC',
  guest_document_number: '',
})

const wizardTitles = {
  confirm: ['Datos del Huésped', 'Asignar Habitación', 'Confirmar'],
  checkin: ['Verificar Datos', 'Verificar Habitación', 'Registrar Check-in'],
  checkout: ['Resumen de Estadía', 'Confirmar Check-out'],
  cancel: ['Confirmar Cancelación'],
}

const title = computed(() => {
  if (props.action === 'confirm') return 'Confirmar Reserva'
  if (props.action === 'checkin') return 'Registrar Check-in'
  if (props.action === 'checkout') return 'Registrar Check-out'
  if (props.action === 'cancel') return 'Cancelar Reserva'
  return ''
})

const currentTitles = computed(() => wizardTitles[props.action] || [])
const maxSteps = computed(() => currentTitles.value.length)

const confirmedStatus = {
  confirm: 'confirmada',
  checkin: 'en_curso',
  checkout: 'finalizada',
  cancel: 'cancelada'
}

const confirmLabel = computed(() => {
  if (props.action === 'confirm') return 'Confirmar Reserva'
  if (props.action === 'checkin') return 'Registrar Check-in'
  if (props.action === 'checkout') return 'Registrar Check-out'
  if (props.action === 'cancel') return 'Sí, Cancelar'
  return 'Confirmar'
})

const availableRooms = computed(() => {
  return props.rooms
    .filter(r => !props.reservation?.room_type_id || r.room_type_id === props.reservation.room_type_id)
    .map(r => ({ label: `Hab. ${r.number} - Piso ${r.floor} (Cap. ${r.capacity})`, id: r.id }))
})

const currentRoomNumber = computed(() => {
  if (props.action === 'checkin' && props.reservation?.room_number) return props.reservation.room_number
  const found = availableRooms.value.find(r => r.id === roomId.value)
  return found ? found.label.split(' ')[1] : 'Sin asignar'
})

watch(() => props.reservation, (res) => {
  if (res) {
    step.value = 1
    roomId.value = res.room_id || ''
    guest.value = {
      guest_name: res.guest_name || '',
      guest_email: res.guest_email || '',
      guest_phone: res.guest_phone || '',
      guest_document_type: res.guest_document_type || 'CC',
      guest_document_number: res.guest_document_number || '',
    }
  }
})

async function handleComplete () {
  if ((props.action === 'confirm' || props.action === 'checkin') && !guest.value.guest_name) {
    $q.notify({ type: 'negative', message: 'Nombre del huésped es requerido' })
    return
  }
  
  if (props.action === 'checkin' && !roomId.value && !props.reservation.room_id) {
    $q.notify({ type: 'negative', message: 'Debe asignar una habitación' })
    return
  }

  loading.value = true
  try {
    const resId = props.reservation.id
    
    // Update reservation data if needed
    if (props.action === 'confirm' || props.action === 'checkin') {
      await api.put(`/reservations/${resId}`, {
        ...guest.value,
        room_type_id: props.reservation.room_type_id,
        check_in: props.reservation.check_in,
        check_out: props.reservation.check_out,
        room_id: roomId.value || props.reservation.room_id || '',
        notes: props.reservation.notes || '',
        total_price: props.reservation.total_price || 0,
      })
    }

    // Update status
    await api.put(`/reservations/${resId}/status`, {
      status: confirmedStatus[props.action],
      room_id: roomId.value || props.reservation.room_id || '',
    })

    $q.notify({ type: 'positive', message: 'Operación realizada con éxito' })
    emit('complete')
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error al actualizar' })
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}

.bg-emerald-1 { background-color: #ecfdf5; }
.emerald-5 { background-color: #10b981; }
.emerald-6 { color: #059669; }

.bg-blue-1 { background-color: #eff6ff; }
.bg-red-1 { background-color: #fef2f2; }

.bg-slate-50 { background-color: #f8fafc; }
.border-slate-2 { border-color: #e2e8f0; }
.bg-slate-1 { background-color: #f1f5f9; }
.slate-7 { color: #334155; }
</style>
