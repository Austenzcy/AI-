<template>
  <div class="page import-page">
    <header class="page-header">
      <div>
        <h1 class="page-title">DOCX 题库导入</h1>
        <p class="page-subtitle">请上传按固定格式整理的 Word 文档。系统会根据标题层级和固定字段生成题库结构。</p>
      </div>
    </header>

    <el-collapse class="format-collapse">
      <el-collapse-item title="DOCX 格式要求" name="format">
        <div class="format-grid">
          <p><strong>标题 1</strong>：题库标题</p>
          <p><strong>标题 2</strong>：大类</p>
          <p><strong>标题 3</strong>：题型</p>
          <p><strong>标题 4</strong>：小技巧，可选</p>
          <p><strong>题目：</strong> 新题目标题</p>
          <p><strong>题目正文：</strong> 题目内容，可多段</p>
          <p><strong>解题思路：</strong> 解题思路，可多段</p>
          <p><strong>详细解析：</strong> 详细解析，可多段</p>
          <p><strong>标签：</strong> 用中文逗号、英文逗号或顿号分隔</p>
          <p><strong>难度：</strong> 基础 / 中等 / 困难</p>
          <p><strong>来源：</strong> 自整理 / 往年试卷 / 课本例题</p>
        </div>
      </el-collapse-item>
    </el-collapse>

    <section class="upload-panel content-card">
      <div class="file-picker">
        <el-button @click="fileInput?.click()">选择 DOCX</el-button>
        <span>{{ selectedFile?.name || '仅支持 .docx，单个文件最大 20MB' }}</span>
        <input ref="fileInput" class="file-input" type="file" accept=".docx" @change="handleFileSelect" />
      </div>
      <el-button type="primary" :loading="parsing" :disabled="!selectedFile" @click="parseDocx">上传并解析</el-button>
    </section>

    <section v-if="preview" class="preview-layout">
      <aside class="content-card preview-side">
        <h2>导入预览</h2>
        <p>{{ preview.nodes.length }} 个节点 · {{ preview.questions.length }} 道题</p>
        <el-alert v-if="preview.warnings?.length" type="warning" :closable="false" show-icon>
          <template #title>解析提示</template>
          <ul class="warning-list">
            <li v-for="warning in preview.warnings" :key="warning">{{ warning }}</li>
          </ul>
        </el-alert>
        <div class="node-list">
          <div v-for="node in preview.nodes" :key="node.tempId" class="node-item" :style="{ paddingLeft: `${nodeIndent(node)}px` }">
            <el-tag size="small" effect="plain">{{ node.nodeType }}</el-tag>
            <el-input v-model="node.nodeName" size="small" />
          </div>
        </div>
      </aside>

      <main class="content-card preview-main">
        <div class="section-head">
          <h2>题库信息</h2>
          <el-button type="primary" :loading="importing" :disabled="!canImport" @click="confirmImport">确认导入</el-button>
        </div>
        <el-form label-position="top" :model="preview.bank">
          <div class="form-row">
            <el-form-item label="题库标题">
              <el-input v-model="preview.bank.title" />
            </el-form-item>
            <el-form-item label="课程">
              <el-input v-model="preview.bank.course" />
            </el-form-item>
          </div>
          <div class="form-row">
            <el-form-item label="学校">
              <el-input v-model="preview.bank.school" placeholder="可选" />
            </el-form-item>
            <el-form-item label="公开状态">
              <el-radio-group v-model="preview.bank.visibility">
                <el-radio-button value="private">私有</el-radio-button>
                <el-radio-button value="public">公开</el-radio-button>
              </el-radio-group>
            </el-form-item>
          </div>
          <el-form-item label="题库简介">
            <el-input v-model="preview.bank.description" type="textarea" :rows="3" />
          </el-form-item>
        </el-form>

        <div class="question-preview">
          <h2>题目预览</h2>
          <el-collapse v-if="preview.questions.length">
            <el-collapse-item v-for="question in preview.questions" :key="question.tempId" :title="question.title || '未命名题目'" :name="question.tempId">
              <el-form label-position="top" :model="question">
                <div class="form-row">
                  <el-form-item label="题目标题">
                    <el-input v-model="question.title" />
                  </el-form-item>
                  <el-form-item label="所属节点">
                    <el-select v-model="question.nodeTempId" style="width: 100%">
                      <el-option v-for="node in preview.nodes" :key="node.tempId" :label="node.nodeName" :value="node.tempId" />
                    </el-select>
                  </el-form-item>
                </div>
                <el-form-item label="题目正文">
                  <el-input v-model="question.questionText" type="textarea" :rows="4" />
                </el-form-item>
                <el-form-item label="解题思路">
                  <el-input v-model="question.idea" type="textarea" :rows="3" />
                </el-form-item>
                <el-form-item label="详细解析">
                  <el-input v-model="question.answerText" type="textarea" :rows="5" />
                </el-form-item>
                <div class="form-row three">
                  <el-form-item label="标签">
                    <el-input :model-value="question.tags.join('，')" @update:model-value="question.tags = splitTags($event)" />
                  </el-form-item>
                  <el-form-item label="难度">
                    <el-select v-model="question.difficulty" style="width: 100%">
                      <el-option label="基础" value="基础" />
                      <el-option label="中等" value="中等" />
                      <el-option label="困难" value="困难" />
                    </el-select>
                  </el-form-item>
                  <el-form-item label="来源">
                    <el-input v-model="question.source" />
                  </el-form-item>
                </div>
              </el-form>
            </el-collapse-item>
          </el-collapse>
          <EmptyState v-else title="未识别到任何题目" description="请检查 DOCX 是否使用了“题目：”字段。" />
        </div>
      </main>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import EmptyState from '@/components/EmptyState.vue'
import { importService } from '@/services/importService'
import { uploadImportDocx, validateImportDocx } from '@/services/storageService'
import { useUserStore } from '@/stores/userStore'
import type { ParsedBankImport, ParsedImportNode } from '@/types/models'

const router = useRouter()
const userStore = useUserStore()
const fileInput = ref<HTMLInputElement | null>(null)
const selectedFile = ref<File | null>(null)
const preview = ref<ParsedBankImport | null>(null)
const parsing = ref(false)
const importing = ref(false)

const canImport = computed(() => Boolean(preview.value?.bank.title.trim() && preview.value.questions.length && preview.value.nodes.length))

function handleFileSelect(event: Event) {
  const input = event.target as HTMLInputElement
  selectedFile.value = input.files?.[0] || null
  if (!selectedFile.value) return
  try {
    validateImportDocx(selectedFile.value)
  } catch (error) {
    selectedFile.value = null
    if (fileInput.value) fileInput.value.value = ''
    ElMessage.error(error instanceof Error ? error.message : '仅支持 .docx 文件')
  }
}

async function parseDocx() {
  if (!selectedFile.value) return
  parsing.value = true
  try {
    validateImportDocx(selectedFile.value)
    await userStore.loadCurrentUser()
    const userId = userStore.currentUser?._id || 'guest'
    const uploaded = await uploadImportDocx(selectedFile.value, userId)
    preview.value = await importService.parseDocxBankPreview(uploaded.fileID, selectedFile.value.name)
    ElMessage.success('DOCX 解析完成')
  } catch (error) {
    console.error('[ImportBankView] parse DOCX failed', error)
    ElMessage.error(error instanceof Error ? error.message : 'DOCX 解析失败，请检查文档格式是否符合要求')
  } finally {
    parsing.value = false
  }
}

async function confirmImport() {
  if (!preview.value) return
  importing.value = true
  try {
    const result = await importService.confirmDocxBankImport(preview.value)
    ElMessage.success('题库导入成功')
    router.push(`/bank/${result.bankId}/edit`)
  } catch (error) {
    console.error('[ImportBankView] confirm import failed', error)
    ElMessage.error(error instanceof Error ? error.message : '题库导入失败，请查看控制台日志')
  } finally {
    importing.value = false
  }
}

function splitTags(value: string) {
  return value.split(/[，,、\s]+/).map((item) => item.trim()).filter(Boolean)
}

function nodeIndent(node: ParsedImportNode) {
  if (node.nodeType === '题型') return 20
  if (node.nodeType === '小技巧') return 40
  return 0
}
</script>

<style scoped>
.import-page {
  display: grid;
  gap: 18px;
}

.format-collapse,
.upload-panel,
.preview-side,
.preview-main {
  border-radius: 8px;
}

.format-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 8px 18px;
  color: #41586f;
}

.format-grid p {
  margin: 0;
}

.upload-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px;
}

.file-picker {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #61758a;
}

.file-input {
  display: none;
}

.preview-layout {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 18px;
  align-items: start;
}

.preview-side,
.preview-main {
  padding: 18px;
}

.preview-side h2,
.preview-side p,
.preview-main h2 {
  margin: 0;
}

.preview-side p {
  margin: 6px 0 14px;
  color: #7a8da0;
}

.warning-list {
  margin: 8px 0 0;
  padding-left: 18px;
}

.node-list {
  display: grid;
  gap: 8px;
  margin-top: 14px;
}

.node-item {
  display: grid;
  grid-template-columns: 64px 1fr;
  gap: 8px;
  align-items: center;
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.form-row.three {
  grid-template-columns: 1.4fr 120px 1fr;
}

.question-preview {
  display: grid;
  gap: 12px;
  margin-top: 16px;
}

@media (max-width: 980px) {
  .preview-layout,
  .form-row,
  .form-row.three {
    grid-template-columns: 1fr;
  }

  .upload-panel {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>
