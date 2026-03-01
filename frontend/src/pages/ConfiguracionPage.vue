<template>
  <q-page class="q-pa-md lg:q-pa-xl" data-testid="configuracion-page">
    <!-- Header -->
    <div class="row items-center justify-between q-mb-lg gap-md">
      <div>
        <div class="text-h4 font-bold tracking-tight">Configuración</div>
        <div class="text-subtitle2 text-grey-7 q-mt-xs">Configuración general del hotel</div>
      </div>
      <q-btn
        color="primary"
        icon="save"
        :label="saving ? 'Guardando...' : 'Guardar Cambios'"
        :loading="saving"
        no-caps
        rounded
        unelevated
        @click="handleSave"
        data-testid="save-settings-btn"
      />
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="flex flex-center py-20">
      <q-spinner-dots color="primary" size="40px" />
    </div>

    <div v-else-if="settings" class="row q-col-gutter-lg">
      <!-- Hotel Data -->
      <div class="col-12 col-md-6">
        <q-card flat bordered class="rounded-borders shadow-1 full-height">
          <q-card-section class="bg-grey-2 q-pa-md border-b">
            <div class="row items-center gap-sm">
              <q-icon name="apartment" color="primary" size="24px" />
              <div class="text-h6 font-bold">Datos del Hotel</div>
            </div>
          </q-card-section>

          <q-card-section class="q-gutter-y-md q-pa-lg">
            <div>
              <div class="text-caption text-weight-bold q-mb-xs">Nombre del Hotel</div>
              <q-input v-model="settings.hotel_name" outlined dense data-testid="hotel-name-input" />
            </div>

            <!-- Theme Color Setting -->
            <div>
              <div class="text-caption text-weight-bold q-mb-xs">Color del Tema Principal</div>
              <q-input
                v-model="settings.theme_color"
                outlined
                dense
                class="cursor-pointer"
              >
                <template v-slot:append>
                  <q-icon name="colorize" class="cursor-pointer">
                    <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                      <q-color v-model="settings.theme_color" no-header no-footer />
                    </q-popup-proxy>
                  </q-icon>
                </template>
                <template v-slot:prepend>
                  <div class="q-ml-xs rounded-borders" :style="{ width: '20px', height: '20px', backgroundColor: settings.theme_color, border: '1px solid #ccc' }"></div>
                </template>
              </q-input>
            </div>

            <div class="row q-col-gutter-md">
              <div class="col-6">
                <div class="text-caption text-weight-bold q-mb-xs">Moneda</div>
                <q-input v-model="settings.currency" outlined dense data-testid="currency-input" />
              </div>
              <div class="col-6">
                <div class="text-caption text-weight-bold q-mb-xs">Tasa de Impuesto (%)</div>
                <q-input v-model.number="settings.tax_rate" type="number" step="0.1" outlined dense data-testid="tax-rate-input" />
              </div>
            </div>
          </q-card-section>
        </q-card>
      </div>

      <!-- Policies -->
      <div class="col-12 col-md-6">
        <q-card flat bordered class="rounded-borders shadow-1 full-height">
          <q-card-section class="bg-grey-2 q-pa-md border-b">
            <div class="row items-center gap-sm">
              <q-icon name="schedule" color="primary" size="24px" />
              <div class="text-h6 font-bold">Horarios y Políticas</div>
            </div>
          </q-card-section>

          <q-card-section class="q-gutter-y-md q-pa-lg">
            <div class="row q-col-gutter-md">
              <div class="col-6">
                <div class="text-caption text-weight-bold q-mb-xs">Hora de Check-in</div>
                <q-input v-model="settings.check_in_time" type="time" outlined dense data-testid="checkin-time-input" />
              </div>
              <div class="col-6">
                <div class="text-caption text-weight-bold q-mb-xs">Hora de Check-out</div>
                <q-input v-model="settings.check_out_time" type="time" outlined dense data-testid="checkout-time-input" />
              </div>
            </div>
            <div>
              <div class="text-caption text-weight-bold q-mb-xs">Política de Cancelación</div>
              <q-input v-model="settings.cancellation_policy" type="textarea" outlined dense rows="3" data-testid="cancel-policy-input" />
            </div>
          </q-card-section>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { api } from 'boot/axios'
import { useQuasar } from 'quasar'
import { useSettingsStore } from 'src/stores/settings'

const $q = useQuasar()
const settingsStore = useSettingsStore()

const settings = ref(null)
const loading = ref(true)
const saving = ref(false)

async function fetchData () {
  loading.value = true
  try {
    const response = await api.get('/settings')
    settings.value = response.data
  } catch (err) {
    console.error('Error fetching settings', err)
  } finally {
    loading.value = false
  }
}

async function handleSave () {
  saving.value = true
  try {
    await settingsStore.saveSettings(settings.value)
    $q.notify({ type: 'positive', message: 'Configuración guardada' })
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Error al guardar' })
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}

.border-b {
  border-bottom: 1px solid #e5e7eb;
}
</style>
