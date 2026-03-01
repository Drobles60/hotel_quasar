<template>
  <q-dialog :model-value="modelValue" @update:model-value="$emit('update:model-value', $event)" persistent>
    <q-card v-if="room" style="max-width: 900px; width: 95vw; height: 90vh;" class="column no-border-radius-lg overflow-hidden" data-testid="room-modal">
      <!-- Header -->
      <q-card-section :class="`${sc.color} text-white q-pa-lg col-auto`" style="border-radius: 0;">
        <div class="row items-center justify-between no-wrap">
          <div class="row items-center no-wrap">
            <div class="bg-white-opacity-20 backdrop-blur row flex-center q-mr-md" style="width: 60px; height: 60px; border-radius: 12px; flex-shrink: 0;">
              <span class="text-h4 text-weight-bold">{{ room.number }}</span>
            </div>
            <div class="col overflow-hidden">
              <h2 class="text-h5 text-weight-bold q-ma-none ellipsis">Habitación {{ room.number }}</h2>
              <div class="text-caption" style="opacity: 0.9">
                {{ room.room_type?.name || 'Sin tipo' }} · Piso {{ room.floor }} · {{ room.capacity }} personas
              </div>
            </div>
          </div>
          <q-badge color="white-opacity-20" text-color="white" class="text-weight-bold q-px-md q-py-sm" style="font-size: 14px">
            {{ sc.label }}
          </q-badge>
        </div>
        
        <div v-if="room.current_guest" class="q-mt-md row items-center q-gutter-x-sm bg-white-opacity-15 rounded-borders q-pa-sm">
          <q-icon name="person" size="20px" />
          <span class="text-weight-medium text-subtitle2 ellipsis">{{ room.current_guest }}</span>
        </div>
      </q-card-section>

      <!-- Tabs Navigation -->
      <q-tabs
        v-model="activeTab"
        class="bg-white text-grey-7 col-auto"
        active-color="primary"
        indicator-color="primary"
        align="left"
        narrow-indicator
        no-caps
        dense
        data-testid="room-modal-tabs"
      >
        <q-tab v-for="t in tabs" :key="t.value" :name="t.value" :icon="t.icon" :label="t.label" class="q-px-md q-py-sm" />
      </q-tabs>

      <q-separator />

      <!-- Tabs Content -->
      <q-card-section class="col overflow-auto q-pa-none">
        <q-scroll-area class="full-height">
          <div class="q-pa-lg">
            <q-tab-panels v-model="activeTab" animated class="bg-transparent">
              <q-tab-panel name="checkin" class="q-pa-none">
                <tab-checkin :room="room" @update="handleUpdate" />
              </q-tab-panel>
              
              <q-tab-panel name="resumen" class="q-pa-none">
                <tab-resumen :room="room" @status-change="handleStatusChange" />
              </q-tab-panel>
              
              <q-tab-panel name="consumos" class="q-pa-none">
                <tab-consumos :room="room" />
              </q-tab-panel>
              
              <q-tab-panel name="servicio" class="q-pa-none">
                <tab-housekeeping :room="room" />
              </q-tab-panel>
              
              <q-tab-panel name="factura" class="q-pa-none">
                <tab-factura :room="room" />
              </q-tab-panel>
              
              <q-tab-panel name="pago" class="q-pa-none">
                <tab-pago :room="room" @update="handleUpdate" />
              </q-tab-panel>
            </q-tab-panels>
          </div>
        </q-scroll-area>
      </q-card-section>

      <q-separator />
      
      <q-card-actions align="right" class="q-pa-sm col-auto">
        <q-btn flat label="Cerrar" color="grey-7" @click="$emit('update:model-value', false)" no-caps />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'

import TabCheckin from './room-modal/TabCheckin.vue'
import TabResumen from './room-modal/TabResumen.vue'
import TabConsumos from './room-modal/TabConsumos.vue'
import TabHousekeeping from './room-modal/TabHousekeeping.vue'
import TabFactura from './room-modal/TabFactura.vue'
import TabPago from './room-modal/TabPago.vue'

const props = defineProps({
  modelValue: Boolean,
  room: Object
})

const emit = defineEmits(['update:model-value', 'update'])
const $q = useQuasar()

const activeTab = ref('resumen')

const statusConfig = {
  disponible: { color: 'bg-emerald-5', label: 'Disponible' },
  reservada: { color: 'bg-orange-5', label: 'Reservada' },
  ocupada: { color: 'bg-red-5', label: 'Ocupada' },
  limpieza: { color: 'bg-blue-5', label: 'Limpieza' },
  mantenimiento: { color: 'bg-purple-5', label: 'Mantenimiento' },
}

const sc = computed(() => statusConfig[props.room?.status] || statusConfig.disponible)

const tabs = [
  { value: 'checkin', label: 'Check-in', icon: 'person_add' },
  { value: 'resumen', label: 'Resumen', icon: 'bed' },
  { value: 'consumos', label: 'Consumos', icon: 'shopping_cart' },
  { value: 'servicio', label: 'Limpieza', icon: 'cleaning_services' },
  { value: 'factura', label: 'Factura', icon: 'receipt' },
  { value: 'pago', label: 'Pago', icon: 'payments' },
]

watch(() => props.modelValue, (isOpen) => {
  if (isOpen && props.room) {
    if (props.room.status === 'disponible' && !props.room.current_reservation) {
      activeTab.value = 'checkin'
    } else {
      activeTab.value = 'resumen'
    }
  }
})

async function handleStatusChange (newStatus) {
  try {
    await api.put(`/rooms/${props.room.id}/status`, { status: newStatus })
    $q.notify({ type: 'positive', message: `Estado cambiado a ${statusConfig[newStatus]?.label}` })
    emit('update')
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error' })
  }
}

function handleUpdate() {
  emit('update')
}
</script>

<style lang="scss" scoped>
.no-border-radius-lg {
  border-radius: 16px;
}

.rounded-borders {
  border-radius: 12px;
}

.bg-emerald-5 { background-color: #10b981; }
.bg-orange-5 { background-color: #f59e0b; }
.bg-red-5 { background-color: #ef4444; }
.bg-blue-5 { background-color: #3b82f6; }
.bg-purple-5 { background-color: #a855f7; }

.bg-white-opacity-20 {
  background-color: rgba(255, 255, 255, 0.2);
}

.bg-white-opacity-15 {
  background-color: rgba(255, 255, 255, 0.15);
}

.shrink-0 {
  flex-shrink: 0;
}
</style>
