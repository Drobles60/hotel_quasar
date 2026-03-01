<template>
  <q-layout view="lHh Lpr lFf">
    <q-page-container>
      <div class="login-root fixed-full">

        <!-- Ambient background -->
        <div class="login-bg" />
        <div class="login-overlay" />

        <!-- Floating particles decoration -->
        <div class="particle p1" />
        <div class="particle p2" />
        <div class="particle p3" />

        <!-- Card -->
        <q-card class="login-card relative-position z-top">
          <!-- Top accent bar -->
          <div class="login-card__accent" />

          <q-card-section class="text-center q-pa-xl q-pb-md">
            <!-- Logo -->
            <div class="login-logo q-mx-auto q-mb-lg">
              <q-icon name="hotel" size="28px" color="white" />
            </div>

            <div class="font-serif text-weight-bold text-grey-9 q-mb-xs" style="font-size: 26px;">
              Casa Alma
            </div>
            <div class="text-grey-5" style="font-size: 13px;">
              Sistema de Gestión Hotelera
            </div>
          </q-card-section>

          <q-card-section class="q-px-xl q-pb-lg q-pt-sm">
            <q-form @submit.prevent="handleSubmit" class="q-gutter-md">

              <div>
                <div class="field-label">Correo electrónico</div>
                <q-input
                  v-model="email"
                  placeholder="admin@casaalma.com"
                  outlined dense type="email"
                  :rules="[val => !!val || 'El correo es obligatorio']"
                  hide-bottom-space
                  class="login-input"
                />
              </div>

              <div>
                <div class="field-label">Contraseña</div>
                <q-input
                  v-model="password"
                  placeholder="••••••••"
                  outlined dense
                  :type="showPw ? 'text' : 'password'"
                  :rules="[val => !!val || 'La contraseña es obligatoria']"
                  hide-bottom-space
                  class="login-input"
                >
                  <template v-slot:append>
                    <q-icon
                      :name="showPw ? 'visibility_off' : 'visibility'"
                      class="cursor-pointer text-grey-5"
                      size="18px"
                      @click="showPw = !showPw"
                    />
                  </template>
                </q-input>
              </div>

              <q-btn
                type="submit"
                color="primary"
                class="full-width login-btn q-mt-xs"
                :loading="loading"
                unelevated no-caps
                label="Ingresar"
              />
            </q-form>

            <div class="text-center text-grey-5 q-mt-lg" style="font-size: 11px; letter-spacing: 0.5px;">
              © 2025 Casa Alma · Hotel Management
            </div>
          </q-card-section>
        </q-card>

      </div>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useAuthStore } from 'src/stores/auth'

const $q = useQuasar()
const router = useRouter()
const authStore = useAuthStore()

const email = ref('')
const password = ref('')
const showPw = ref(false)
const loading = ref(false)

async function handleSubmit() {
  if (!email.value || !password.value) {
    $q.notify({ type: 'negative', message: 'Complete todos los campos' })
    return
  }
  loading.value = true
  try {
    await authStore.login(email.value, password.value)
    $q.notify({ type: 'positive', message: '¡Bienvenido a Casa Alma!' })
    router.push('/habitaciones')
  } catch (err) {
    $q.notify({ type: 'negative', message: err.response?.data?.detail || 'Credenciales inválidas' })
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.font-serif { font-family: 'Playfair Display', serif; }

/* ── Root Layout ─────────────────────────────── */
.login-root {
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #0f0e17;
}

/* ── Background ──────────────────────────────── */
.login-bg {
  position: absolute; inset: 0;
  background-image: url('https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1400&q=80');
  background-size: cover; background-position: center;
}
.login-overlay {
  position: absolute; inset: 0;
  background: linear-gradient(135deg, rgba(0,0,0,0.70) 0%, rgba(15,14,23,0.85) 100%);
}

/* ── Decorative Particles ────────────────────── */
.particle {
  position: absolute;
  border-radius: 50%;
  opacity: 0.18;
  animation: float 8s ease-in-out infinite;
}
.p1 { width: 300px; height: 300px; background: var(--q-primary, #db6e37); top: -80px; right: -80px; animation-delay: 0s; }
.p2 { width: 200px; height: 200px; background: #6366f1; bottom: -60px; left: -60px; animation-delay: 3s; }
.p3 { width: 120px; height: 120px; background: var(--q-primary, #db6e37); bottom: 30%; right: 10%; animation-delay: 5s; }

@keyframes float {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(10px, -20px) scale(1.05); }
}

/* ── Card ────────────────────────────────────── */
.login-card {
  width: 100%;
  max-width: 380px;
  border-radius: 20px !important;
  overflow: hidden;
  box-shadow: 0 32px 80px rgba(0,0,0,0.4) !important;
  animation: cardIn 600ms cubic-bezier(.4,0,.2,1) both;
  background: #ffffff !important;
}
@keyframes cardIn {
  from { opacity: 0; transform: translateY(30px) scale(0.97); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}

.login-card__accent {
  height: 4px;
  background: linear-gradient(90deg, var(--q-primary, #db6e37), #f59e0b);
}

/* ── Logo ────────────────────────────────────── */
.login-logo {
  width: 56px; height: 56px;
  border-radius: 16px;
  background: var(--q-primary, #db6e37);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 24px color-mix(in srgb, var(--q-primary, #db6e37) 40%, transparent);
}

/* ── Form Elements ───────────────────────────── */
.field-label {
  font-size: 12px;
  font-weight: 700;
  color: #374151;
  margin-bottom: 6px;
  letter-spacing: 0.03em;
}

.login-input {
  border-radius: 10px;
}

.login-btn {
  border-radius: 10px;
  padding: 10px;
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.02em;
}
</style>
