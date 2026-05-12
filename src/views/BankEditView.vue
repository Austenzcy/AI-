<template>
  <div class="editor-page">
    <header v-if="detail" class="editor-header">
      <div>
        <h1>{{ detail.bank.title }}</h1>
        <p>{{ detail.bank.description || '暂无简介' }}</p>
      </div>
      <div class="editor-actions">
        <el-tag :type="detail.bank.visibility === 'public' ? 'success' : 'info'">
          {{ detail.bank.visibility === 'public' ? '公开' : '私有' }}
        </el-tag>
        <el-button @click="router.push(`/bank/${detail.bank._id}`)">查看题库</el-button>
      </div>
    </header>
    <div v-if="detail" class="editor-grid">
      <NodeTreePanel
        :bank-id="detail.bank._id"
        :nodes="detail.nodes"
        editable
        @select="selectNode"
        @create="createNode"
        @update="updateNode"
        @delete="deleteNode"
      />
      <QuestionListPanel
        :selected-node="selectedNode"
        :questions="nodeQuestions"
        :active-question-id="selectedQuestion?._id"
        editable
        @create="newQuestion"
        @select="selectedQuestion = $event"
        @delete="deleteQuestion"
      />
      <QuestionEditorPanel
        :bank-id="detail.bank._id"
        :selected-node="selectedNode"
        :question="selectedQuestion"
        editable
        @save="saveQuestion"
      />
    </div>
    <div v-else class="page">
      <EmptyState title="正在读取题库" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import NodeTreePanel from '@/components/NodeTreePanel.vue'
import QuestionListPanel from '@/components/QuestionListPanel.vue'
import QuestionEditorPanel from '@/components/QuestionEditorPanel.vue'
import EmptyState from '@/components/EmptyState.vue'
import { bankService } from '@/services/bankService'
import { nodeService } from '@/services/nodeService'
import { questionService } from '@/services/questionService'
import { resolveQuestionImageUrls } from '@/services/storageService'
import type { BankDetail, BankNode, NodeInput, Question, QuestionInput } from '@/types/models'

const props = defineProps<{ bankId: string }>()
const router = useRouter()
const detail = ref<BankDetail | null>(null)
const selectedNode = ref<BankNode | null>(null)
const selectedQuestion = ref<Question | null>(null)

const nodeQuestions = computed(() => {
  if (!detail.value || !selectedNode.value) return []
  return detail.value.questions
    .filter((question) => question.nodeId === selectedNode.value?._id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
})

onMounted(loadDetail)

async function loadDetail() {
  detail.value = await bankService.getBankDetail(props.bankId)
  await resolveQuestionImageUrls(detail.value.questions)
  selectedNode.value = detail.value.nodes[0] || null
  selectedQuestion.value = selectedNode.value ? detail.value.questions.find((q) => q.nodeId === selectedNode.value?._id) || null : null
}

function selectNode(node: BankNode) {
  selectedNode.value = node
  selectedQuestion.value = detail.value?.questions.find((question) => question.nodeId === node._id) || null
}

async function createNode(input: NodeInput) {
  await nodeService.createNode(input)
  ElMessage.success('节点已创建')
  await loadDetail()
}

async function updateNode(nodeId: string, input: Partial<NodeInput>) {
  await nodeService.updateNode(nodeId, input)
  ElMessage.success('节点已更新')
  await loadDetail()
}

async function deleteNode(node: BankNode) {
  await ElMessageBox.confirm(`确定删除「${node.nodeName}」及其子节点和题目吗？`, '删除节点', { type: 'warning' })
  await nodeService.deleteNode(node._id)
  ElMessage.success('节点已删除')
  await loadDetail()
}

function newQuestion() {
  selectedQuestion.value = null
}

async function saveQuestion(questionId: string | null, input: QuestionInput) {
  if (questionId) {
    await questionService.updateQuestion(questionId, input)
    ElMessage.success('题目已保存')
  } else {
    await questionService.createQuestion(input)
    ElMessage.success('题目已创建')
  }
  await loadDetail()
}

async function deleteQuestion(question: Question) {
  await ElMessageBox.confirm(`确定删除「${question.title}」吗？`, '删除题目', { type: 'warning' })
  await questionService.deleteQuestion(question._id)
  ElMessage.success('题目已删除')
  await loadDetail()
}
</script>

<style scoped>
.editor-page {
  min-height: calc(100vh - 64px);
}

.editor-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 24px;
  border-bottom: 1px solid #e5edf5;
  background: #fff;
}

.editor-header h1,
.editor-header p {
  margin: 0;
}

.editor-header h1 {
  font-size: 22px;
  color: #102a43;
}

.editor-header p {
  margin-top: 6px;
  color: #6b7c8f;
}

.editor-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.editor-grid {
  display: grid;
  grid-template-columns: minmax(260px, 0.82fr) minmax(310px, 1fr) minmax(420px, 1.45fr);
  height: calc(100vh - 129px);
  min-height: 620px;
  border-top: 1px solid #edf2f7;
}

@media (max-width: 1060px) {
  .editor-grid {
    grid-template-columns: 1fr;
    height: auto;
  }
}
</style>
