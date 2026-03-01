<template>
  <div class="q-gutter-y-md" data-testid="tab-checkin">
    <div v-if="hasReservation" class="q-pa-md rounded-borders bg-emerald-1 border-emerald-2">
      <div class="row items-center q-gutter-x-sm text-emerald-9">
        <q-icon name="check_circle" size="20px" />
        <span class="text-weight-bold">Huésped Registrado</span>
      </div>
      <p class="text-caption text-emerald-8 q-mt-xs q-mb-none">Esta habitación ya tiene un huésped activo</p>
    </div>
    
    <div v-else class="q-pa-md rounded-borders bg-blue-1 border-blue-2">
      <div class="row items-center q-gutter-x-sm text-blue-9">
        <q-icon name="person_add" size="20px" />
        <span class="text-weight-bold">Nuevo Check-in</span>
      </div>
      <p class="text-caption text-blue-8 q-mt-xs q-mb-none">Complete los datos del huésped</p>
    </div>

    <div class="q-gutter-y-sm">
      <!-- Guest Name -->
      <div>
        <div class="text-caption text-weight-bold q-mb-xs row items-center">
          <q-icon name="person" size="14px" class="q-mr-xs" /> Nombre del Huésped *
        </div>
        <q-input 
          v-model="form.guest_name" 
          outlined 
          dense 
          placeholder="Nombre completo"
          :disable="hasReservation"
          data-testid="guest-name-input"
        />
      </div>

      <!-- Document -->
      <div class="row q-col-gutter-sm">
        <div class="col-4">
          <div class="text-caption text-weight-bold q-mb-xs row items-center">
            <q-icon name="badge" size="14px" class="q-mr-xs" /> Tipo Doc.
          </div>
          <q-select
            v-model="form.guest_document_type"
            :options="['CC', 'CE', 'PP', 'NIT']"
            outlined
            dense
            :disable="hasReservation"
            data-testid="doc-type-select"
          />
        </div>
        <div class="col-8">
          <div class="text-caption text-weight-bold q-mb-xs">Número de Documento *</div>
          <q-input 
            v-model="form.guest_document_number" 
            outlined 
            dense 
            placeholder="123456789"
            :disable="hasReservation"
            data-testid="doc-number-input"
          />
        </div>
      </div>

      <!-- Contact -->
      <div class="row q-col-gutter-sm">
        <div class="col-6">
          <div class="text-caption text-weight-bold q-mb-xs row items-center">
            <q-icon name="phone" size="14px" class="q-mr-xs" /> Teléfono
          </div>
          <q-input 
            v-model="form.guest_phone" 
            outlined 
            dense 
            placeholder="+57 300 123 4567"
            :disable="hasReservation"
            data-testid="guest-phone-input"
          />
        </div>
        <div class="col-6">
          <div class="text-caption text-weight-bold q-mb-xs row items-center">
            <q-icon name="mail" size="14px" class="q-mr-xs" /> Email
          </div>
          <q-input 
            v-model="form.guest_email" 
            outlined 
            dense 
            placeholder="correo@ejemplo.com"
            :disable="hasReservation"
            data-testid="guest-email-input"
          />
        </div>
      </div>

      <!-- Dates -->
      <div class="row q-col-gutter-sm">
        <div class="col-6">
          <div class="text-caption text-weight-bold q-mb-xs row items-center">
            <q-icon name="calendar_today" size="14px" class="q-mr-xs" /> Check-in *
          </div>
          <q-input 
            v-model="form.check_in" 
            type="date" 
            outlined 
            dense 
            :disable="hasReservation"
            data-testid="checkin-date-input"
          />
        </div>
        <div class="col-6">
          <div class="text-caption text-weight-bold q-mb-xs row items-center">
            <q-icon name="calendar_today" size="14px" class="q-mr-xs" /> Check-out *
          </div>
          <q-input 
            v-model="form.check_out" 
            type="date" 
            outlined 
            dense 
            :disable="hasReservation"
            data-testid="checkout-date-input"
          />
        </div>
      </div>

      <!-- Notes -->
      <div>
        <div class="text-caption text-weight-bold q-mb-xs row items-center">
          <q-icon name="notes" size="14px" class="q-mr-xs" /> Notas
        </div>
        <q-input 
          v-model="form.notes" 
          type="textarea" 
          outlined 
          dense 
          placeholder="Observaciones adicionales..."
          rows="2"
          :disable="hasReservation"
          data-testid="notes-input"
        />
      </div>

      <q-btn 
        v-if="!hasReservation"
        color="primary"
        class="full-width q-mt-md rounded-borders"
        label="Realizar Check-in"
        icon="login"
        unelevated
        no-caps
        :loading="loading"
        @click="handleSubmit"
        data-testid="checkin-submit-btn"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'

const props = defineProps({
  room: { type: Object, required: true }
})

const emit = defineEmits(['update'])
const $q = useQuasar()

const loading = ref(false)
const hasReservation = ref(!!props.room.current_reservation)

const form = ref({
  guest_name: '',
  guest_email: '',
  guest_phone: '',
  guest_document_type: 'CC',
  guest_document_number: '',
  check_in: new Date().toISOString().split('T')[0],
  check_out: '',
  notes: '',
  room_type_id: props.room.room_type_id || '',
  room_id: props.room.id,
  total_price: 0
})

onMounted(() => {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  form.value.check_out = tomorrow.toISOString().split('T')[0]
  
  syncWithRoom()
})

watch(() => props.room, () => {
  hasReservation.value = !!props.room.current_reservation
  syncWithRoom()
}, { deep: true })

function syncWithRoom() {
  if (props.room.current_reservation) {
    const res = props.room.current_reservation
    form.value = {
      ...form.value,
      guest_name: res.guest_name || '',
      guest_email: res.guest_email || '',
      guest_phone: res.guest_phone || '',
      guest_document_type: res.guest_document_type || 'CC',
      guest_document_number: res.guest_document_number || '',
      check_in: res.check_in || form.value.check_in,
      check_out: res.check_out || form.value.check_out,
    }
  }
}

async function handleSubmit () {
  if (!form.value.guest_name || !form.value.check_in || !form.value.check_out) {
    $q.notify({ type: 'negative', message: 'Complete los campos obligatorios' })
    return
  }

  loading.value = true
  try {
    const res = await api.post('/reservations', {
      ...form.value,
      room_type_id: props.room.room_type_id,
      room_id: props.room.id
    })
    
    await api.put(`/reservations/${res.data.id}/status`, {
      status: 'en_curso',
      room_id: props.room.id
    })
    
    $q.notify({ type: 'positive', message: 'Check-in realizado exitosamente' })
    emit('update')
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error al realizar check-in' })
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
.border-emerald-2 { border: 1px solid #10b981; }
.text-emerald-9 { color: #064e3b; }
.text-emerald-8 { color: #065f46; }

.bg-blue-1 { background-color: #eff6ff; }
.border-blue-2 { border: 1px solid #3b82f6; }
.text-blue-9 { color: #1e3a8a; }
.text-blue-8 { color: #1e40af; }
</style>
