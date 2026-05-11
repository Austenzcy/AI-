<template>
  <section class="panel">
    <div class="panel-head">
      <div>
        <h2>{{ question ? '编辑题目' : '新增题目' }}</h2>
        <p>{{ selectedNode ? `所属节点：${selectedNode.nodeName}` : '先选择一个节点' }}</p>
      </div>
      <el-button v-if="question && editable" type="primary" :disabled="!form.title.trim()" @click="submit">保存题目</el-button>
    </div>
    <EmptyState v-if="!selectedNode" title="请选择左侧节点" description="题目需要放在具体的大类、题型或小技巧下面。" />
    <el-form v-else label-position="top" :model="form" class="editor-form">
      <el-form-item label="题目标题">
        <el-input v-model="form.title" :disabled="!editable" placeholder="例如：基础解系向量个数判断" />
      </el-form-item>
      <el-form-item label="题目正文">
        <el-input v-model="form.questionText" :disabled="!editable" type="textarea" :rows="5" />
      </el-form-item>
      <el-form-item label="解题思路">
        <el-input v-model="form.idea" :disabled="!editable" type="textarea" :rows="4" />
      </el-form-item>
      <el-form-item label="详细解析">
        <el-input v-model="form.answerText" :disabled="!editable" type="textarea" :rows="6" />
      </el-form-item>
      <div class="form-row">
        <el-form-item label="难度">
          <el-select v-model="form.difficulty" :disabled="!editable" style="width: 100%">
            <el-option label="基础" value="基础" />
            <el-option label="中等" value="中等" />
            <el-option label="困难" value="困难" />
          </el-select>
        </el-form-item>
        <el-form-item label="来源">
          <el-input v-model="form.source" :disabled="!editable" placeholder="课本例题 / 往年试卷 / 自整理" />
        </el-form-item>
      </div>
      <el-form-item label="标签">
        <el-input v-model="tagText" :disabled="!editable" placeholder="用逗号或空格分隔，例如：秩，基础解系" />
      </el-form-item>
      <el-button v-if="!question && editable" type="primary" :disabled="!form.title.trim()" @click="submit">创建题目</el-button>
    </el-form>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import type { BankNode, Difficulty, Question, QuestionInput } from '@/types/models'
import { parseTags, stringifyTags } from '@/utils/tags'
import EmptyState from './EmptyState.vue'

const props = defineProps<{
  bankId: string
  selectedNode: BankNode | null
  question: Question | null
  editable?: boolean
}>()

const emit = defineEmits<{
  save: [questionId: string | null, input: QuestionInput]
}>()

const form = reactive({
  title: '',
  questionText: '',
  idea: '',
  answerText: '',
  difficulty: '基础' as Difficulty,
  source: '',
})
const tagText = ref('')

watch(
  () => [props.question, props.selectedNode] as const,
  ([question]) => {
    form.title = question?.title || ''
    form.questionText = question?.questionText || ''
    form.idea = question?.idea || ''
    form.answerText = question?.answerText || ''
    form.difficulty = question?.difficulty || '基础'
    form.source = question?.source || ''
    tagText.value = question ? stringifyTags(question.tags) : ''
  },
  { immediate: true },
)

function submit() {
  if (!props.selectedNode) return
  emit('save', props.question?._id || null, {
    bankId: props.bankId,
    nodeId: props.selectedNode._id,
    ...form,
    title: form.title.trim(),
    tags: parseTags(tagText.value),
  })
}
</script>

<style scoped>
.panel {
  height: 100%;
  padding: 16px;
  overflow: auto;
  background: #fff;
}

.panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

h2,
p {
  margin: 0;
}

h2 {
  font-size: 18px;
  color: #102a43;
}

p {
  margin-top: 4px;
  color: #7a8da0;
  font-size: 13px;
}

.editor-form {
  max-width: 680px;
}

.form-row {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 12px;
}

@media (max-width: 720px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
