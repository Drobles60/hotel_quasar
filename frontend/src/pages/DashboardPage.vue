<template>
  <q-page class="q-pa-md lg:q-pa-xl" data-testid="dashboard-page">
    <div class="q-mb-lg">
      <div class="text-h4 font-bold tracking-tight">Dashboard</div>
      <div class="text-subtitle2 text-grey-7 q-mt-xs">Resumen general del hotel</div>
    </div>

    <!-- Stats Grid -->
    <div class="row q-col-gutter-lg q-mb-xl">
      <div class="col-12 col-sm-6 col-lg-3">
        <stat-card
          icon="bed"
          label="Total Habitaciones"
          :value="stats?.total_rooms"
          :sub="`${stats?.available} disponibles`"
          color="bg-primary"
        />
      </div>
      <div class="col-12 col-sm-6 col-lg-3">
        <stat-card
          icon="group"
          label="Ocupación"
          :value="`${stats?.occupancy_rate}%`"
          :sub="`${stats?.occupied} ocupadas`"
          color="bg-secondary"
        />
      </div>
      <div class="col-12 col-sm-6 col-lg-3">
        <stat-card
          icon="event_available"
          label="Check-ins Hoy"
          :value="stats?.today_checkins"
          :sub="`${stats?.today_checkouts} check-outs`"
          color="bg-blue-6"
        />
      </div>
      <div class="col-12 col-sm-6 col-lg-3">
        <stat-card
          icon="attach_money"
          label="Ingresos del Mes"
          :value="formatCOP(stats?.monthly_revenue)"
          color="bg-emerald-6"
        />
      </div>
    </div>

    <div class="row q-col-gutter-lg">
      <!-- Recent Reservations -->
      <div class="col-12 col-lg-8">
        <q-card flat bordered class="rounded-borders shadow-1">
          <q-card-section class="flex justify-between items-center q-pb-sm">
            <div class="text-h6 font-bold">Reservas Recientes</div>
            <q-btn flat color="primary" label="Ver todas" icon-right="arrow_forward" to="/reservas" no-caps dense />
          </q-card-section>

          <q-card-section>
            <q-list separator v-if="stats?.recent_reservations?.length">
              <q-item v-for="r in stats.recent_reservations.slice(0, 6)" :key="r.id" class="q-py-md hover-grey rounded-borders">
                <q-item-section>
                  <q-item-label class="text-weight-bold">{{ r.guest_name }}</q-item-label>
                  <q-item-label caption class="text-grey-7">
                    {{ r.room_type_name }} · {{ r.check_in }} → {{ r.check_out }}
                  </q-item-label>
                </q-item-section>

                <q-item-section side>
                  <div class="flex items-center gap-sm">
                    <div class="text-weight-bold text-subtitle2">{{ formatCOP(r.total_price) }}</div>
                    <q-badge :color="statusMap[r.status]?.color || 'grey'" :label="statusMap[r.status]?.label || r.status" />
                  </div>
                </q-item-section>
              </q-item>
            </q-list>
            <div v-else class="text-center q-py-lg text-grey-7">
              Sin reservas recientes
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- Room Status -->
      <div class="col-12 col-lg-4">
        <q-card flat bordered class="rounded-borders shadow-1 full-height">
          <q-card-section>
            <div class="text-h6 font-bold">Estado de Habitaciones</div>
          </q-card-section>

          <q-card-section class="q-gutter-y-md">
            <div v-for="item in roomStatuses" :key="item.label" class="flex justify-between items-center">
              <div class="flex items-center">
                <div :class="`h-12 w-12 rounded-full ${item.color} q-mr-sm`" style="width: 12px; height: 12px;" />
                <div class="text-body2">{{ item.label }}</div>
              </div>
              <div class="text-h6 font-bold">{{ item.value }}</div>
            </div>

            <div class="q-mt-lg">
              <div class="h-12 rounded-pill bg-grey-2 overflow-hidden flex" style="height: 12px;">
                <div v-if="stats" class="full-height flex no-wrap full-width">
                  <div class="bg-emerald-5 transition-all" :style="{ width: `${(stats.available / stats.total_rooms) * 100}%` }" />
                  <div class="bg-primary transition-all" :style="{ width: `${(stats.occupied / stats.total_rooms) * 100}%` }" />
                  <div class="bg-blue-5 transition-all" :style="{ width: `${(stats.reserved / stats.total_rooms) * 100}%` }" />
                  <div class="bg-amber-5 transition-all" :style="{ width: `${(stats.maintenance / stats.total_rooms) * 100}%` }" />
                </div>
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { api } from 'boot/axios'
import { formatCOP } from 'src/utils/format'
import StatCard from 'src/components/StatCard.vue'

const stats = ref(null)
const loading = ref(true)

const statusMap = {
  pendiente: { label: 'Pendiente', color: 'orange' },
  confirmada: { label: 'Confirmada', color: 'primary' },
  en_curso: { label: 'En curso', color: 'blue' },
  finalizada: { label: 'Finalizada', color: 'grey' },
  cancelada: { label: 'Cancelada', color: 'negative' },
  no_show: { label: 'No show', color: 'negative' },
}

const roomStatuses = computed(() => [
  { label: 'Disponibles', value: stats.value?.available || 0, color: 'bg-emerald-5' },
  { label: 'Ocupadas', value: stats.value?.occupied || 0, color: 'bg-primary' },
  { label: 'Reservadas', value: stats.value?.reserved || 0, color: 'bg-blue-5' },
  { label: 'Mantenimiento', value: stats.value?.maintenance || 0, color: 'bg-amber-5' },
])

onMounted(async () => {
  try {
    const response = await api.get('/dashboard/stats')
    stats.value = response.data
  } catch (err) {
    console.error('Error loading stats', err)
  } finally {
    loading.value = false
  }
})
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}

.rounded-pill {
  border-radius: 100px;
}

.bg-emerald-5 {
  background-color: #10b981;
}

.bg-blue-5 {
  background-color: #3b82f6;
}

.bg-amber-5 {
  background-color: #f59e0b;
}

.hover-grey:hover {
  background-color: #f9fafb;
}
</style>
