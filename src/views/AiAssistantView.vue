<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">AI 助手</h1>
        <p class="page-subtitle">第一版先保留入口，后续接入 DeepSeek 或腾讯混元。</p>
      </div>
    </header>

    <div class="ai-grid">
      <section class="content-card ai-panel">
        <h2>向助手提问</h2>
        <el-input
          v-model="prompt"
          type="textarea"
          :rows="8"
          placeholder="例如：这道题是什么类型？帮我找几道基础解系证明题。低秩扰动题一般怎么做？"
        />
        <el-button type="primary" @click="ask">发送</el-button>
      </section>
      <section class="content-card ai-panel">
        <h2>回答</h2>
        <p class="text-block">{{ answer }}</p>
        <h2>相关题目</h2>
        <EmptyState title="后续将从题库中检索相关题目" description="当前版本请先使用题目搜索功能。" />
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import EmptyState from '@/components/EmptyState.vue'

const prompt = ref('')
const answer = ref('AI 功能将在后续版本接入。当前可以先使用题库搜索功能。')

function ask() {
  answer.value = 'AI 功能将在后续版本接入。当前可以先使用题库搜索功能。'
}
</script>

<style scoped>
.ai-grid {
  display: grid;
  grid-template-columns: minmax(320px, 0.9fr) minmax(360px, 1.1fr);
  gap: 16px;
}

.ai-panel {
  display: grid;
  gap: 14px;
  align-content: start;
  padding: 20px;
}

h2 {
  margin: 0;
  font-size: 18px;
  color: #102a43;
}

@media (max-width: 860px) {
  .ai-grid {
    grid-template-columns: 1fr;
  }
}
</style>
