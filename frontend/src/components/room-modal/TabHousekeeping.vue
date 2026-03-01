<template>
  <div class="q-gutter-y-md animate-fade-in" data-testid="tab-housekeeping">
    <div class="q-pa-md rounded-borders border-grey-2 border" style="border-width: 1px; border-style: solid;">
      <div class="text-caption text-weight-bold text-grey-7 uppercase q-mb-sm">Estado de Limpieza</div>
      <q-badge 
        :color="hkStatusConfig[hk?.status]?.badgeColor || 'grey'" 
        class="text-weight-bold q-px-lg q-py-sm"
        style="font-size: 14px"
      >
        {{ hkStatusConfig[hk?.status]?.label || hk?.status || '...' }}
      </q-badge>
      <div v-if="hk?.updated_by" class="text-caption text-grey-6 q-mt-sm">
        Última actualización: {{ hk.updated_by }}
      </div>
    </div>

    <div class="row q-col-gutter-sm">
      <div v-for="(cfg, key) in hkStatusConfig" :key="key" class="col-4">
        <q-btn
          class="full-width rounded-borders q-py-md"
          :color="hk?.status === key ? cfg.btnColor : 'grey-2'"
          :text-color="hk?.status === key ? 'white' : 'grey-9'"
          :unelevated="hk?.status === key"
          :outline="hk?.status !== key"
          @click="changeStatus(key)"
          :disable="hk?.status === key"
          no-caps
          data-testid="hk-status-btn"
        >
          {{ cfg.label }}
        </q-btn>
      </div>
    </div>

    <div>
      <div class="text-weight-bold text-subtitle2 q-mb-sm">Historial de Limpieza</div>
      
      <div v-if="loading" class="flex flex-center q-py-md">
        <q-spinner-dots color="primary" size="24px" />
      </div>
      
      <div v-else-if="!hk?.history || hk.history.length === 0" class="text-center q-py-xl bg-grey-2 rounded-borders">
        <q-icon name="history" color="grey-4" size="48px" class="q-mb-sm" />
        <div class="text-caption text-grey-7">Sin historial registrado</div>
      </div>
      
      <q-scroll-area v-else style="height: 200px;" class="bg-grey-2 rounded-borders q-pa-sm">
        <div class="q-gutter-y-sm">
          <div v-for="(h, i) in reversedHistory" :key="i" class="bg-white q-pa-sm rounded-borders row items-start no-wrap shadow-sm">
            <div :class="`h-12 w-12 rounded-full q-mt-xs q-mr-sm ${hkStatusConfig[h.status]?.dotColor || 'bg-grey-4'}`" style="width: 12px; height: 12px;" />
            <div class="col">
              <div class="row items-center justify-between">
                <span class="text-weight-bold text-caption">{{ h.changed_by_name }}</span>
                <q-badge outline :color="hkStatusConfig[h.status]?.badgeColor" class="text-caption" style="font-size: 10px">
                  {{ hkStatusConfig[h.status]?.label }}
                </q-badge>
              </div>
              <div class="text-grey-7" style="font-size: 10px">{{ formatDateTime(h.changed_at) }}</div>
            </div>
          </div>
        </div>
      </q-scroll-area>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'

const props = defineProps({
  room: { type: Object, required: true }
})

const $q = useQuasar()

const hk = ref(null)
const loading = ref(true)

const hkStatusConfig = {
  pendiente: { label: 'Pendiente', badgeColor: 'orange', btnColor: 'orange-5', dotColor: 'bg-orange-5' },
  en_proceso: { label: 'En Proceso', badgeColor: 'blue', btnColor: 'blue-5', dotColor: 'bg-blue-5' },
  finalizado: { label: 'Finalizado', badgeColor: 'emerald', btnColor: 'emerald-5', dotColor: 'bg-emerald-5' },
}

async function fetchData () {
  loading.value = true
  try {
    const response = await api.get(`/rooms/${props.room.id}/housekeeping`)
    hk.value = response.data
  } catch (err) {
    console.error('Error fetching housekeeping data', err)
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchData()
})

const reversedHistory = computed(() => {
  if (!hk.value?.history) return []
  return [...hk.value.history].reverse()
})

async function changeStatus (status) {
  try {
    await api.patch(`/rooms/${props.room.id}/housekeeping`, { status })
    $q.notify({ type: 'positive', message: `Estado actualizado a: ${hkStatusConfig[status]?.label}` })
    fetchData()
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error' })
  }
}

function formatDateTime (dateStr) {
  return new Date(dateStr).toLocaleString('es-CO')
}
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}

.border-grey-2 { border-color: #e5e7eb; }

.bg-emerald-5 { background-color: #10b981; }
.bg-orange-5 { background-color: #f59e0b; }
.bg-blue-5 { background-color: #3b82f6; }

.orange-5 { background-color: #f59e0b; }
.blue-5 { background-color: #3b82f6; }
.emerald-5 { background-color: #10b981; }
</style>
