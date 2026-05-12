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
    <el-form v-else label-position="top" :model="form" class="editor-form" @paste="handlePaste">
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
      <el-form-item label="题目图片">
        <div class="image-uploader">
          <div class="image-actions">
            <el-button :loading="uploading" :disabled="!editable || form.images.length >= 5" @click="fileInput?.click()">
              上传图片
            </el-button>
            <span>也可以直接粘贴截图</span>
            <input ref="fileInput" class="file-input" type="file" accept="image/png,image/jpg,image/jpeg,image/webp" multiple @change="handleFileSelect" />
          </div>
          <div v-if="form.images.length" class="preview-grid">
            <div v-for="image in form.images" :key="image.fileID" class="preview-card">
              <img :src="image.url || image.fileID" :alt="image.name" />
              <div class="preview-info">
                <span>{{ image.name }}</span>
                <el-button v-if="editable" link type="danger" @click="removeImage(image.fileID)">删除</el-button>
              </div>
            </div>
          </div>
        </div>
      </el-form-item>
      <el-form-item label="好题推介">
        <el-checkbox v-model="form.isFeatured" :disabled="!editable">设为好题推介</el-checkbox>
        <el-input
          v-if="form.isFeatured"
          v-model="form.featuredReason"
          :disabled="!editable"
          type="textarea"
          :rows="3"
          placeholder="写一句推荐理由，例如：这道题很好地串起了秩与基础解系。"
        />
      </el-form-item>
      <el-button v-if="!question && editable" type="primary" :disabled="!form.title.trim()" @click="submit">创建题目</el-button>
    </el-form>
  </section>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { BankNode, Difficulty, Question, QuestionImage, QuestionInput } from '@/types/models'
import { parseTags, stringifyTags } from '@/utils/tags'
import { uploadQuestionImage, validateQuestionImage } from '@/services/storageService'
import { useUserStore } from '@/stores/userStore'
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

const userStore = useUserStore()
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const tempUploadId = ref(`temp-${Date.now()}`)
const form = reactive({
  title: '',
  questionText: '',
  idea: '',
  answerText: '',
  difficulty: '基础' as Difficulty,
  source: '',
  images: [] as QuestionImage[],
  isFeatured: false,
  featuredReason: '',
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
    form.images = question?.images ? [...question.images] : []
    form.isFeatured = Boolean(question?.isFeatured)
    form.featuredReason = question?.featuredReason || ''
    tagText.value = question ? stringifyTags(question.tags) : ''
    if (!question) tempUploadId.value = `temp-${Date.now()}`
  },
  { immediate: true },
)

async function uploadFiles(files: File[]) {
  if (!props.editable || !files.length) return
  uploading.value = true
  try {
    const userId = userStore.currentUser?._id || 'guest'
    for (const file of files) {
      validateQuestionImage(file, form.images.length)
      const image = await uploadQuestionImage(file, userId, props.question?._id || tempUploadId.value)
      form.images.push(image)
    }
    ElMessage.success('图片上传成功')
  } catch (error) {
    console.error('[QuestionEditorPanel] upload image failed', error)
    ElMessage.error(error instanceof Error ? error.message : '图片上传失败，请稍后重试')
  } finally {
    uploading.value = false
    if (fileInput.value) fileInput.value.value = ''
  }
}

function handleFileSelect(event: Event) {
  const input = event.target as HTMLInputElement
  uploadFiles(Array.from(input.files || []))
}

function handlePaste(event: ClipboardEvent) {
  const files = Array.from(event.clipboardData?.files || []).filter((file) => file.type.startsWith('image/'))
  if (!files.length) return
  event.preventDefault()
  uploadFiles(files)
}

function removeImage(fileID: string) {
  form.images = form.images.filter((image) => image.fileID !== fileID)
}

function submit() {
  if (!props.selectedNode) return
  emit('save', props.question?._id || null, {
    bankId: props.bankId,
    nodeId: props.selectedNode._id,
    ...form,
    title: form.title.trim(),
    tags: parseTags(tagText.value),
    images: [...form.images],
    isFeatured: form.isFeatured,
    featuredReason: form.featuredReason.trim(),
    featuredAt: form.isFeatured ? props.question?.featuredAt || new Date().toISOString() : null,
    contentFormat: 'plain',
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

.image-uploader {
  display: grid;
  gap: 12px;
  width: 100%;
}

.image-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #7a8da0;
  font-size: 13px;
}

.file-input {
  display: none;
}

.preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(128px, 1fr));
  gap: 10px;
}

.preview-card {
  padding: 8px;
  border: 1px solid #e2ebf3;
  border-radius: 8px;
  background: #f8fbff;
}

.preview-card img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 6px;
  background: #eef3f8;
}

.preview-info {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 6px;
  font-size: 12px;
}

.preview-info span {
  min-width: 0;
  overflow: hidden;
  color: #52677c;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (max-width: 720px) {
  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
