<template>
  <div class="q-gutter-y-md" data-testid="tab-resumen">
    <div :class="`q-pa-md rounded-borders ${sc.lightBg} border-${sc.name} border`" style="border-width: 1px; border-style: solid;">
      <div class="row items-center q-gutter-x-md q-mb-md">
        <q-avatar :color="sc.color" text-color="white" size="48px">
          <q-icon :name="sc.icon" />
        </q-avatar>
        <div>
          <div :class="`text-h6 text-weight-bold ${sc.text}`">{{ sc.label }}</div>
          <div class="text-caption text-grey-7">Hab. {{ room.number }} · Piso {{ room.floor }}</div>
        </div>
      </div>
      
      <div class="row q-col-gutter-sm">
        <div class="col-6">
          <div class="bg-white q-pa-sm rounded-borders border-grey-2">
            <div class="text-grey-7 text-caption">Tipo</div>
            <div class="text-weight-bold">{{ room.room_type?.name || '—' }}</div>
          </div>
        </div>
        <div class="col-6">
          <div class="bg-white q-pa-sm rounded-borders border-grey-2">
            <div class="text-grey-7 text-caption">Capacidad</div>
            <div class="text-weight-bold">{{ room.capacity }} personas</div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="room.current_reservation" class="q-pa-md rounded-borders border-grey-2 border scroll-area" style="border-width: 1px; border-style: solid;">
      <div class="row items-center q-gutter-x-sm q-mb-sm">
        <q-icon name="person" color="primary" size="20px" />
        <span class="text-weight-bold">Huésped Actual</span>
      </div>
      
      <div class="bg-grey-2 q-pa-md rounded-borders q-mb-md">
        <div class="text-h6 text-weight-bold">{{ room.current_reservation.guest_name }}</div>
        <div v-if="room.current_reservation.guest_phone" class="text-caption text-grey-7 row items-center">
          <q-icon name="phone" size="14px" class="q-mr-xs" /> {{ room.current_reservation.guest_phone }}
        </div>
        <div v-if="room.current_reservation.guest_email" class="text-caption text-grey-7 row items-center">
          <q-icon name="mail" size="14px" class="q-mr-xs" /> {{ room.current_reservation.guest_email }}
        </div>
      </div>
      
      <div class="row q-col-gutter-sm">
        <div class="col-6">
          <div class="bg-grey-2 q-pa-sm rounded-borders row items-center no-wrap">
            <q-icon name="login" color="emerald-6" size="18px" class="q-mr-sm" />
            <div>
              <div class="text-caption text-grey-7">Check-in</div>
              <div class="text-weight-bold text-caption">{{ room.current_reservation.check_in }}</div>
            </div>
          </div>
        </div>
        <div class="col-6">
          <div class="bg-grey-2 q-pa-sm rounded-borders row items-center no-wrap">
            <q-icon name="logout" color="red-6" size="18px" class="q-mr-sm" />
            <div>
              <div class="text-caption text-grey-7">Check-out</div>
              <div class="text-weight-bold text-caption">{{ room.current_reservation.check_out }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div>
      <div class="text-caption text-weight-bold text-grey-7 text-uppercase q-mb-sm">Cambiar Estado</div>
      <div class="row q-col-gutter-sm">
        <div v-for="(cfg, key) in statusConfig" :key="key" class="col-4 col-sm-2">
          <q-btn
            stack
            class="full-width rounded-borders q-py-sm"
            :color="room.status === key ? cfg.color : 'grey-2'"
            :text-color="room.status === key ? 'white' : 'grey-9'"
            :unelevated="room.status === key"
            :outline="room.status !== key"
            @click="$emit('status-change', key)"
            :disable="room.status === key"
            data-testid="status-btn"
          >
            <q-icon :name="cfg.icon" size="20px" class="q-mb-xs" />
            <div style="font-size: 10px">{{ cfg.label }}</div>
          </q-btn>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  room: { type: Object, required: true }
})

defineEmits(['status-change'])

const statusConfig = {
  disponible: { name: 'emerald', color: 'emerald-5', lightBg: 'bg-emerald-1', text: 'text-emerald-9', icon: 'check_circle', label: 'Disponible' },
  reservada: { name: 'orange', color: 'orange-5', lightBg: 'bg-orange-1', text: 'text-orange-9', icon: 'schedule', label: 'Reservada' },
  ocupada: { name: 'red', color: 'red-5', lightBg: 'bg-red-1', text: 'text-red-9', icon: 'person', label: 'Ocupada' },
  limpieza: { name: 'blue', color: 'blue-5', lightBg: 'bg-blue-1', text: 'text-blue-9', icon: 'cleaning_services', label: 'Limpieza' },
  mantenimiento: { name: 'purple', color: 'purple-5', lightBg: 'bg-purple-1', text: 'text-purple-9', icon: 'build', label: 'Mant.' },
}

const sc = computed(() => statusConfig[props.room.status] || statusConfig.disponible)
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}

.border-grey-2 { border-color: #e5e7eb; }

.bg-emerald-1 { background-color: #ecfdf5; }
.border-emerald { border-color: #10b981; }
.text-emerald-9 { color: #064e3b; }
.emerald-5 { background-color: #10b981; }

.bg-orange-1 { background-color: #fff7ed; }
.border-orange { border-color: #f59e0b; }
.text-orange-9 { color: #7c2d12; }
.orange-5 { background-color: #f59e0b; }

.bg-red-1 { background-color: #fef2f2; }
.border-red { border-color: #ef4444; }
.text-red-9 { color: #7f1d1d; }
.red-5 { background-color: #ef4444; }

.bg-blue-1 { background-color: #eff6ff; }
.border-blue { border-color: #3b82f6; }
.text-blue-9 { color: #1e3a8a; }
.blue-5 { background-color: #3b82f6; }

.bg-purple-1 { background-color: #faf5ff; }
.border-purple { border-color: #a855f7; }
.text-purple-9 { color: #581c87; }
.purple-5 { background-color: #a855f7; }

.emerald-6 { color: #059669; }
.red-6 { color: #dc2626; }
</style>
