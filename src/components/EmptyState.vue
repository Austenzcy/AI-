<template>
  <div class="empty">
    <el-icon size="34"><Files /></el-icon>
    <p>{{ title }}</p>
    <span v-if="description">{{ description }}</span>
  </div>
</template>

<script setup lang="ts">
import { Files } from '@element-plus/icons-vue'

defineProps<{
  title: string
  description?: string
}>()
</script>

<style scoped>
.empty {
  display: grid;
  place-items: center;
  gap: 8px;
  min-height: 180px;
  padding: 32px;
  border: 1px dashed #c9d8e6;
  border-radius: 8px;
  color: #7b8fa4;
  background: rgba(255, 255, 255, 0.72);
  text-align: center;
}

.empty p {
  margin: 0;
  font-weight: 700;
  color: #41586f;
}

.empty span {
  font-size: 14px;
}
</style>
