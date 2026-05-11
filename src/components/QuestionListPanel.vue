<template>
  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>题目列表</h2>
        <p>{{ selectedNode ? selectedNode.nodeName : '请选择一个结构节点' }}</p>
      </div>
      <el-button v-if="editable" size="small" type="primary" :icon="Plus" :disabled="!selectedNode" @click="$emit('create')">
        新增题目
      </el-button>
    </div>
    <div class="filters">
      <el-input v-model="keyword" clearable placeholder="搜索当前节点题目" />
      <el-select v-model="tagFilter" clearable placeholder="按标签筛选">
        <el-option v-for="tag in tags" :key="tag" :label="tag" :value="tag" />
      </el-select>
    </div>
    <div v-if="filteredQuestions.length" class="question-list">
      <button
        v-for="question in filteredQuestions"
        :key="question._id"
        class="question-item"
        :class="{ active: question._id === activeQuestionId }"
        @click="$emit('select', question)"
      >
        <strong>{{ question.title }}</strong>
        <span>{{ question.source || '未填写来源' }} · {{ formatDateTime(question.updatedAt) }}</span>
        <div class="tag-list">
          <el-tag size="small" :type="difficultyType(question.difficulty)">{{ question.difficulty }}</el-tag>
          <el-tag v-for="tag in question.tags" :key="tag" size="small" effect="plain">{{ tag }}</el-tag>
        </div>
        <el-button v-if="editable" link type="danger" size="small" @click.stop="$emit('delete', question)">删除题目</el-button>
      </button>
    </div>
    <EmptyState v-else title="这里还没有题目" description="选择节点后添加题目正文、思路和详细解析。" />
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import type { BankNode, Difficulty, Question } from '@/types/models'
import { formatDateTime } from '@/utils/time'
import { uniqueTags } from '@/utils/tags'
import EmptyState from './EmptyState.vue'

const props = defineProps<{
  selectedNode: BankNode | null
  questions: Question[]
  activeQuestionId?: string
  editable?: boolean
}>()

defineEmits<{
  create: []
  select: [question: Question]
  delete: [question: Question]
}>()

const keyword = ref('')
const tagFilter = ref('')
const tags = computed(() => uniqueTags(props.questions))

const filteredQuestions = computed(() => {
  const key = keyword.value.trim().toLowerCase()
  return props.questions.filter((question) => {
    const matchesKeyword =
      !key ||
      [question.title, question.questionText, question.idea, question.source, question.tags.join(' ')]
        .join(' ')
        .toLowerCase()
        .includes(key)
    const matchesTag = !tagFilter.value || question.tags.includes(tagFilter.value)
    return matchesKeyword && matchesTag
  })
})

function difficultyType(difficulty: Difficulty) {
  if (difficulty === '基础') return 'success'
  if (difficulty === '中等') return 'warning'
  return 'danger'
}
</script>

<style scoped>
.panel {
  height: 100%;
  padding: 14px;
  overflow: auto;
  border-right: 1px solid #e5edf5;
  background: #fbfdff;
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
}

h2,
p {
  margin: 0;
}

h2 {
  font-size: 16px;
  color: #102a43;
}

p {
  margin-top: 4px;
  color: #7a8da0;
  font-size: 13px;
}

.filters {
  display: grid;
  gap: 8px;
  margin-bottom: 12px;
}

.question-list {
  display: grid;
  gap: 10px;
}

.question-item {
  display: grid;
  gap: 8px;
  width: 100%;
  padding: 12px;
  border: 1px solid #e3ebf3;
  border-radius: 8px;
  background: #fff;
  text-align: left;
  cursor: pointer;
}

.question-item.active {
  border-color: #1f8ef1;
  box-shadow: 0 0 0 2px rgba(31, 142, 241, 0.12);
}

.question-item strong {
  color: #102a43;
}

.question-item span {
  color: #7a8da0;
  font-size: 13px;
}
</style>
