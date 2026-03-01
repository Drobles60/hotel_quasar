<template>
  <q-layout view="lHh Lpr lFf">
    <!-- Mobile Header (shows on small screens only) -->
    <q-header class="mobile-header lt-lg">
      <q-toolbar class="q-px-md" style="height: 56px;">
        <q-btn flat dense round icon="menu" aria-label="Menu" @click="toggleLeftDrawer" class="text-grey-8" />
        <q-toolbar-title class="text-weight-bold text-grey-9" style="font-size: 18px; font-family: 'Playfair Display', serif;">
          {{ settings.hotelName }}
        </q-toolbar-title>
      </q-toolbar>
    </q-header>

    <!-- Sidebar Drawer -->
    <q-drawer
      v-model="leftDrawerOpen"
      show-if-above
      :width="256"
      class="sidebar-drawer"
    >
      <div class="column full-height sidebar-inner">

        <!-- Brand -->
        <div class="q-px-md q-pt-lg q-pb-sm">
          <div class="row items-center no-wrap" style="gap: 10px;">
            <div class="brand-icon row flex-center">
              <q-icon name="hotel" size="18px" color="white" />
            </div>
            <div class="col overflow-hidden">
              <div class="ellipsis text-grey-9 text-weight-bold" style="font-size: 15px; font-family: 'Playfair Display', serif; line-height: 1.2;">
                {{ settings.hotelName }}
              </div>
              <div class="text-grey-5 text-uppercase" style="font-size: 9px; letter-spacing: 1.5px; font-weight: 600;">
                Hotel Management
              </div>
            </div>
          </div>
        </div>

        <q-separator class="q-my-sm" style="opacity: 0.5;" />

        <!-- Navigation -->
        <q-scroll-area class="col">
          <div class="q-px-sm q-pb-sm">
            <template v-for="group in navGroups" :key="group.label">
              <div class="nav-section-label q-px-sm q-pt-md q-pb-xs">{{ group.label }}</div>

              <q-item
                v-for="item in group.items"
                :key="item.to"
                clickable v-ripple
                :to="item.to"
                class="nav-item q-mb-xs"
                active-class="nav-item-active"
                exact-active-class="nav-item-active"
              >
                <q-item-section avatar style="min-width: 34px;">
                  <q-icon :name="item.icon" size="18px" />
                </q-item-section>
                <q-item-section style="font-size: 13.5px; font-weight: 500;">
                  {{ item.label }}
                </q-item-section>
              </q-item>
            </template>
          </div>
        </q-scroll-area>

        <q-separator style="opacity: 0.5;" />

        <!-- User Footer -->
        <div class="q-pa-md">
          <div class="row items-center no-wrap q-mb-sm" style="gap: 10px;">
            <q-avatar size="34px" class="user-avatar text-weight-bold" style="font-size: 14px; flex-shrink: 0;">
              {{ auth.user?.name?.charAt(0)?.toUpperCase() || 'U' }}
            </q-avatar>
            <div class="col overflow-hidden">
              <div class="ellipsis text-weight-medium text-grey-9" style="font-size: 13px;">{{ auth.user?.name }}</div>
              <div class="text-grey-5" style="font-size: 11px;">
                {{ auth.user?.role === 'admin' ? 'Administrador' : 'Recepción' }}
              </div>
            </div>
          </div>
          <q-btn flat no-caps align="left" class="full-width logout-btn" @click="onLogout">
            <q-icon name="logout" size="16px" class="q-mr-xs" />
            Cerrar sesión
          </q-btn>
        </div>

      </div>
    </q-drawer>

    <!-- Page Content -->
    <q-page-container style="background: #f9fafb;">
      <div class="q-pa-md q-pa-sm-lg">
        <router-view />
      </div>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from 'src/stores/auth'
import { useSettingsStore } from 'src/stores/settings'

const router = useRouter()
const auth = useAuthStore()
const settings = useSettingsStore()

const leftDrawerOpen = ref(true)

const navGroups = [
  {
    label: 'Principal',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: 'grid_view' },
    ]
  },
  {
    label: 'Habitaciones',
    items: [
      { to: '/habitaciones', label: 'Tablero', icon: 'bed' },
      { to: '/tipos-habitacion', label: 'Tipos', icon: 'apartment' },
      { to: '/amenities', label: 'Amenities', icon: 'auto_awesome' },
      { to: '/productos', label: 'Productos', icon: 'inventory_2' },
    ]
  },
  {
    label: 'Precios',
    items: [
      { to: '/tarifas', label: 'Tarifas', icon: 'attach_money' },
      { to: '/temporadas', label: 'Temporadas', icon: 'date_range' },
      { to: '/overrides-fecha', label: 'Overrides', icon: 'update' },
    ]
  },
  {
    label: 'Operaciones',
    items: [
      { to: '/reservas', label: 'Reservas', icon: 'book_online' },
    ]
  },
  {
    label: 'Sistema',
    items: [
      { to: '/configuracion', label: 'Configuración', icon: 'tune' },
    ]
  },
]

function toggleLeftDrawer() {
  leftDrawerOpen.value = !leftDrawerOpen.value
}

async function onLogout() {
  auth.logout()
  router.push('/login')
}
</script>

<style lang="scss" scoped>
/* Sidebar container */
.sidebar-drawer {
  background: #ffffff !important;
  border-right: 1px solid #f0f0f0 !important;
}

.sidebar-inner {
  background: #ffffff;
}

/* Brand icon bubble */
.brand-icon {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--q-primary);
  flex-shrink: 0;
}

/* Nav group section label */
.nav-section-label {
  font-size: 10px;
  font-weight: 700;
  color: #9ca3af;
  letter-spacing: 1.3px;
  text-transform: uppercase;
}

/* Nav item base */
.nav-item {
  border-radius: 9px !important;
  min-height: 40px !important;
  color: #6b7280;
  transition: background 140ms, color 140ms;

  &:hover {
    background: #f9fafb !important;
    color: #111827 !important;
  }
}

/* Active nav item — using inline style-based primary because scoped SCSS can't use color-mix reliably */
:deep(.nav-item-active) {
  background: rgba(219, 110, 55, 0.1) !important;
  color: var(--q-primary) !important;
  font-weight: 600 !important;
}

/* User avatar */
.user-avatar {
  background: rgba(219, 110, 55, 0.12);
  color: var(--q-primary);
}

/* Logout button */
.logout-btn {
  border-radius: 8px;
  color: #9ca3af;
  font-size: 13px;
  &:hover {
    color: #ef4444 !important;
    background: #fef2f2 !important;
  }
}

/* Mobile header */
.mobile-header {
  background: #ffffff !important;
  border-bottom: 1px solid #f3f4f6 !important;
  box-shadow: 0 1px 4px rgba(0,0,0,0.05) !important;
}
</style>
