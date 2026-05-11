<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">题目搜索</h1>
        <p class="page-subtitle">搜索自己的题库和所有公开题库中的题目。</p>
      </div>
    </header>

    <div class="search-bar content-card">
      <el-input v-model="keyword" size="large" clearable placeholder="输入题目标题、正文、思路、标签或来源" @keyup.enter="search" />
      <el-button type="primary" size="large" @click="search">搜索</el-button>
    </div>

    <div v-if="results.length" class="results">
      <article v-for="result in results" :key="result.question._id" class="result-card content-card">
        <div>
          <h2>{{ result.question.title }}</h2>
          <p>{{ result.bank.title }} · {{ result.node?.nodeName || '未归类' }} · {{ result.question.source || '未填写来源' }}</p>
        </div>
        <div class="tag-list">
          <el-tag v-for="tag in result.question.tags" :key="tag" size="small">{{ tag }}</el-tag>
        </div>
        <el-button @click="router.push(`/bank/${result.bank._id}`)">查看题库</el-button>
      </article>
    </div>
    <EmptyState v-else title="暂无搜索结果" description="可以搜索“基础解系”“秩”“往年试卷”等关键词。" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import EmptyState from '@/components/EmptyState.vue'
import { searchService } from '@/services/searchService'
import type { SearchResult } from '@/types/models'

const router = useRouter()
const keyword = ref('')
const results = ref<SearchResult[]>([])

async function search() {
  results.value = await searchService.searchQuestions(keyword.value)
}

search()
</script>

<style scoped>
.search-bar {
  display: flex;
  gap: 12px;
  padding: 16px;
  margin-bottom: 16px;
}

.results {
  display: grid;
  gap: 12px;
}

.result-card {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 12px;
  padding: 16px;
}

.result-card h2,
.result-card p {
  margin: 0;
}

.result-card h2 {
  font-size: 18px;
  color: #102a43;
}

.result-card p {
  margin-top: 6px;
  color: #6b7c8f;
}

.tag-list {
  grid-column: 1 / -1;
}

@media (max-width: 720px) {
  .search-bar,
  .result-card {
    grid-template-columns: 1fr;
    flex-direction: column;
  }
}
</style>
