<template>
  <q-card
    flat bordered
    class="room-card"
    :class="`room-card--${room.status}`"
    @click="$emit('click', room)"
  >
    <!-- Status accent bar on top -->
    <div class="room-card__accent" />

    <q-card-section class="q-pa-md">

      <!-- Top: Number + Icon -->
      <div class="row items-start justify-between no-wrap q-mb-sm">
        <div>
          <div class="room-card__number">{{ room.number }}</div>
          <div class="room-card__type">{{ room.room_type?.name || 'Habitación' }}</div>
        </div>
        <q-icon name="bed" size="18px" class="room-card__bed-icon" />
      </div>

      <!-- Middle: Floor & Capacity -->
      <div class="row justify-between room-card__meta q-mb-sm">
        <div class="row items-center q-gutter-x-xs">
          <q-icon name="layers" size="12px" />
          <span>Piso {{ room.floor }}</span>
        </div>
        <div class="row items-center q-gutter-x-xs">
          <q-icon name="group" size="12px" />
          <span>Cap. {{ room.capacity }}</span>
        </div>
      </div>

      <!-- Guest tag (if occupied) -->
      <div v-if="room.current_guest" class="room-card__guest q-mb-sm">
        <q-icon name="person" size="12px" />
        <span class="ellipsis">{{ room.current_guest }}</span>
      </div>

      <!-- Status pill -->
      <div class="room-card__status-pill">
        <div class="room-card__dot" :class="room.status === 'ocupada' ? 'pulse' : ''" />
        {{ sc.label }}
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  room: { type: Object, required: true }
})

defineEmits(['click'])

const statusConfig = {
  disponible:    { label: 'Disponible' },
  reservada:     { label: 'Reservada' },
  ocupada:       { label: 'Ocupada' },
  limpieza:      { label: 'Limpieza' },
  mantenimiento: { label: 'Mantenimiento' },
}

const sc = computed(() => statusConfig[props.room.status] || statusConfig.disponible)
</script>

<style lang="scss" scoped>
/* ── Base Card ───────────────────────────────── */
.room-card {
  border-radius: 14px !important;
  border: 1px solid #f0f0f0 !important;
  background: #ffffff !important;
  cursor: pointer;
  overflow: hidden;
  transition: transform 200ms cubic-bezier(.4,0,.2,1),
              box-shadow 200ms cubic-bezier(.4,0,.2,1);

  &:hover {
    transform: translateY(-3px) scale(1.01);
    box-shadow: 0 8px 24px rgba(0,0,0,0.09) !important;
  }
}

/* Accent top bar (status color) */
.room-card__accent {
  height: 4px;
  width: 100%;
}

/* -- Per-status theming -- */
.room-card--disponible {
  .room-card__accent { background: #10b981; }
  .room-card__status-pill { color: #065f46; background: #d1fae5; }
  .room-card__dot { background: #10b981; }
  .room-card__number { color: #111827; }
}
.room-card--reservada {
  .room-card__accent { background: #f59e0b; }
  .room-card__status-pill { color: #92400e; background: #fef3c7; }
  .room-card__dot { background: #f59e0b; }
}
.room-card--ocupada {
  .room-card__accent { background: #ef4444; }
  .room-card__status-pill { color: #991b1b; background: #fee2e2; }
  .room-card__dot { background: #ef4444; }
}
.room-card--limpieza {
  .room-card__accent { background: #3b82f6; }
  .room-card__status-pill { color: #1e40af; background: #dbeafe; }
  .room-card__dot { background: #3b82f6; }
}
.room-card--mantenimiento {
  .room-card__accent { background: #a855f7; }
  .room-card__status-pill { color: #6b21a8; background: #f3e8ff; }
  .room-card__dot { background: #a855f7; }
}

/* ── Inner Elements ──────────────────────────── */
.room-card__number {
  font-size: 28px;
  font-weight: 700;
  color: #111827;
  line-height: 1;
  font-family: 'Playfair Display', serif;
}

.room-card__type {
  font-size: 11px;
  color: #9ca3af;
  font-weight: 500;
  margin-top: 2px;
  line-height: 1.3;
}

.room-card__bed-icon {
  color: #d1d5db;
  margin-top: 2px;
}

.room-card__meta {
  font-size: 11px;
  color: #9ca3af;
  font-weight: 500;
}

.room-card__guest {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11.5px;
  color: #6b7280;
  background: #f9fafb;
  border-radius: 6px;
  padding: 4px 8px;
  font-weight: 500;
  overflow: hidden;
}

.room-card__status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
  letter-spacing: 0.01em;
}

.room-card__dot {
  width: 6px; height: 6px;
  border-radius: 50%;
  flex-shrink: 0;
}

/* Pulsing dot for occupied rooms */
.pulse {
  animation: pulse-anim 2s infinite;
}
@keyframes pulse-anim {
  0%   { box-shadow: 0 0 0 0 rgba(239,68,68,0.6); }
  70%  { box-shadow: 0 0 0 6px rgba(239,68,68,0); }
  100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); }
}
</style>
