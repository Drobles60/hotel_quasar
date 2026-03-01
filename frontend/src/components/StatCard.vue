<template>
  <q-card flat bordered class="card-hover full-height rounded-borders shadow-1">
    <q-card-section class="q-pa-md">
      <div class="row items-start justify-between no-wrap">
        <div>
          <div class="text-caption text-weight-medium text-grey-7 q-mb-xs">{{ label }}</div>
          <div class="text-h5 text-weight-bold tracking-tight">{{ value !== undefined && value !== null ? value : '...' }}</div>
          <div v-if="sub" class="text-caption text-grey-7 q-mt-xs">{{ sub }}</div>
        </div>
        <div :class="`h-44 w-44 rounded-xl flex flex-center ${color}`" style="width: 44px; height: 44px; border-radius: 12px;">
          <q-icon :name="icon" size="22px" color="white" />
        </div>
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
defineProps({
  icon: String,
  label: String,
  value: [String, Number],
  sub: String,
  color: String
})
</script>

<style lang="scss" scoped>
.rounded-borders {
  border-radius: 12px;
}

.card-hover {
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
  }
}

.tracking-tight {
  letter-spacing: -0.01em;
}
</style>
