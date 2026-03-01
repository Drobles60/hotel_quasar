<template>
  <q-dialog :model-value="modelValue" @update:model-value="$emit('update:model-value', $event)" persistent>
    <q-card style="min-width: 400px; max-width: 500px;" class="rounded-borders">
      <q-card-section class="row items-center q-pb-none">
        <div class="text-h6 font-bold">Nueva Reserva</div>
        <q-space />
        <q-btn icon="close" flat round dense v-close-popup />
      </q-card-section>

      <q-card-section class="q-gutter-y-md">
        <div class="row q-col-gutter-sm">
          <div class="col-6">
            <div class="text-caption text-weight-bold q-mb-xs">Nombre *</div>
            <q-input v-model="form.guest_name" outlined dense data-testid="res-guest-name" />
          </div>
          <div class="col-6">
            <div class="text-caption text-weight-bold q-mb-xs">Email</div>
            <q-input v-model="form.guest_email" outlined dense />
          </div>
        </div>
        
        <div class="row q-col-gutter-sm">
          <div class="col-6">
            <div class="text-caption text-weight-bold q-mb-xs">Teléfono</div>
            <q-input v-model="form.guest_phone" outlined dense />
          </div>
          <div class="col-6">
            <div class="text-caption text-weight-bold q-mb-xs">Documento</div>
            <q-input v-model="form.guest_document_number" outlined dense />
          </div>
        </div>

        <div>
          <div class="text-caption text-weight-bold q-mb-xs">Tipo de Habitación *</div>
          <q-select
            v-model="form.room_type_id"
            :options="roomTypes"
            option-label="name"
            option-value="id"
            emit-value
            map-options
            outlined
            dense
          />
        </div>

        <div class="row q-col-gutter-sm">
          <div class="col-6">
            <div class="text-caption text-weight-bold q-mb-xs">Check-in *</div>
            <q-input v-model="form.check_in" type="date" outlined dense data-testid="res-checkin" />
          </div>
          <div class="col-6">
            <div class="text-caption text-weight-bold q-mb-xs">Check-out *</div>
            <q-input v-model="form.check_out" type="date" outlined dense data-testid="res-checkout" />
          </div>
        </div>

        <div>
          <div class="text-caption text-weight-bold q-mb-xs">Notas</div>
          <q-input v-model="form.notes" outlined dense />
        </div>
      </q-card-section>

      <q-card-actions align="right" class="q-pa-md">
        <q-btn flat label="Cancelar" color="grey" v-close-popup no-caps />
        <q-btn unelevated label="Crear Reserva" color="primary" rounded class="q-px-lg" @click="handleSave" no-caps data-testid="save-reservation-btn" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'

const props = defineProps({
  modelValue: Boolean,
  roomTypes: { type: Array, default: () => [] }
})

const emit = defineEmits(['update:model-value', 'save'])
const $q = useQuasar()

const form = ref({
  guest_name: '',
  guest_email: '',
  guest_phone: '',
  guest_document_type: 'CC',
  guest_document_number: '',
  room_type_id: '',
  room_id: '',
  check_in: '',
  check_out: '',
  notes: '',
  total_price: 0
})

watch(() => props.modelValue, (isOpen) => {
  if (isOpen) {
    form.value = {
      guest_name: '',
      guest_email: '',
      guest_phone: '',
      guest_document_type: 'CC',
      guest_document_number: '',
      room_type_id: props.roomTypes[0]?.id || '',
      room_id: '',
      check_in: '',
      check_out: '',
      notes: '',
      total_price: 0
    }
  }
})

async function handleSave () {
  if (!form.value.guest_name || !form.value.room_type_id || !form.value.check_in || !form.value.check_out) {
    $q.notify({ type: 'negative', message: 'Complete los campos obligatorios' })
    return
  }
  
  try {
    await api.post('/reservations', form.value)
    $q.notify({ type: 'positive', message: 'Reserva creada exitosamente' })
    emit('save')
    emit('update:model-value', false)
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error' })
  }
}
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}
</style>
