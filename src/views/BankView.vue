<template>
  <div class="page">
    <header v-if="detail" class="page-header">
      <div>
        <h1 class="page-title">{{ detail.bank.title }}</h1>
        <p class="page-subtitle">
          {{ detail.bank.authorName }} · {{ detail.bank.course }} ·
          {{ detail.bank.visibility === 'public' ? '公开' : '私有' }}
        </p>
        <p class="intro">{{ detail.bank.description || '暂无简介' }}</p>
      </div>
      <el-button v-if="isAuthor" type="primary" @click="router.push(`/bank/${detail.bank._id}/edit`)">编辑题库</el-button>
    </header>

    <div v-if="detail" class="viewer-grid">
      <NodeTreePanel :bank-id="detail.bank._id" :nodes="detail.nodes" @select="selectedNode = $event" />
      <main class="viewer-main">
        <div class="toolbar">
          <el-input v-model="tagKeyword" clearable placeholder="按标签或题目关键词筛选" />
        </div>
        <div v-if="filteredQuestions.length" class="question-stack">
          <QuestionCard v-for="question in filteredQuestions" :key="question._id" :question="question" />
        </div>
        <EmptyState v-else title="当前节点没有匹配题目" description="可以切换左侧节点或调整筛选词。" />
      </main>
    </div>
    <EmptyState v-else title="正在读取题库" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import NodeTreePanel from '@/components/NodeTreePanel.vue'
import QuestionCard from '@/components/QuestionCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import { bankService } from '@/services/bankService'
import { resolveQuestionImageUrls } from '@/services/storageService'
import { useUserStore } from '@/stores/userStore'
import type { BankDetail, BankNode } from '@/types/models'

const props = defineProps<{ bankId: string }>()
const router = useRouter()
const userStore = useUserStore()
const detail = ref<BankDetail | null>(null)
const selectedNode = ref<BankNode | null>(null)
const tagKeyword = ref('')

const isAuthor = computed(() => detail.value?.bank.authorId === userStore.currentUser?._id)
const filteredQuestions = computed(() => {
  if (!detail.value) return []
  const key = tagKeyword.value.trim().toLowerCase()
  return detail.value.questions.filter((question) => {
    const inNode = selectedNode.value ? question.nodeId === selectedNode.value._id : true
    const matches =
      !key ||
      [question.title, question.questionText, question.tags.join(' '), question.source].join(' ').toLowerCase().includes(key)
    return inNode && matches
  })
})

onMounted(async () => {
  await userStore.loadCurrentUser()
  detail.value = await bankService.getBankDetail(props.bankId)
  await resolveQuestionImageUrls(detail.value.questions)
  selectedNode.value = detail.value.nodes[0] || null
})
</script>

<style scoped>
.intro {
  margin: 12px 0 0;
  color: #445b72;
  line-height: 1.7;
}

.viewer-grid {
  display: grid;
  grid-template-columns: 300px 1fr;
  min-height: 620px;
  border: 1px solid #e5edf5;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
}

.viewer-main {
  padding: 18px;
  background: #fbfdff;
}

.question-stack {
  display: grid;
  gap: 14px;
}

@media (max-width: 860px) {
  .viewer-grid {
    grid-template-columns: 1fr;
  }
}
</style>
