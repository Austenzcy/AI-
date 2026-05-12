<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">公开资料</h1>
        <p class="page-subtitle">上传和下载线性代数相关学习资料，例如往年试卷、复习笔记、课程讲义等。</p>
      </div>
      <el-button type="primary" @click="dialogVisible = true">上传资料</el-button>
    </header>

    <section class="toolbar content-card">
      <el-input v-model="filters.keyword" clearable placeholder="搜索标题、简介、学校、年份或文件名" @input="loadMaterials" />
      <el-select v-model="filters.category" clearable placeholder="分类" @change="loadMaterials">
        <el-option v-for="category in categories" :key="category" :label="category" :value="category" />
      </el-select>
      <el-input v-model="filters.course" clearable placeholder="课程" @input="loadMaterials" />
      <el-select v-model="filters.sortBy" @change="loadMaterials">
        <el-option label="最新上传" value="latest" />
        <el-option label="下载量最多" value="downloads" />
      </el-select>
    </section>

    <section v-if="materials.length" class="material-grid">
      <article v-for="material in materials" :key="material._id" class="material-card content-card">
        <div class="material-head">
          <div>
            <h2>{{ material.title }}</h2>
            <p>{{ material.description || '暂无简介' }}</p>
          </div>
          <el-tag>{{ material.category }}</el-tag>
        </div>
        <dl>
          <div><dt>课程</dt><dd>{{ material.course }}</dd></div>
          <div><dt>年份</dt><dd>{{ material.year || '未填写' }}</dd></div>
          <div><dt>上传者</dt><dd>{{ material.uploaderName }}</dd></div>
          <div><dt>文件</dt><dd>{{ material.fileName }}</dd></div>
          <div><dt>大小</dt><dd>{{ formatSize(material.fileSize) }}</dd></div>
          <div><dt>下载</dt><dd>{{ material.downloadCount }} 次</dd></div>
        </dl>
        <div class="material-actions">
          <span>{{ formatDate(material.createdAt) }}</span>
          <el-button :loading="downloadingId === material._id" type="primary" plain @click="downloadMaterial(material)">下载</el-button>
        </div>
      </article>
    </section>
    <EmptyState v-else title="暂无公开资料" description="可以上传课程讲义、往年试卷或复习笔记。" />

    <p class="notice">请仅上传用于课程学习交流的资料，不要上传侵权、无关或包含个人隐私的内容。</p>

    <el-dialog v-model="dialogVisible" title="上传资料" width="560px">
      <el-form label-position="top" :model="form">
        <el-form-item label="标题">
          <el-input v-model="form.title" placeholder="例如：2024 线性代数期末试卷" />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
        <div class="form-row">
          <el-form-item label="分类">
            <el-select v-model="form.category" style="width: 100%">
              <el-option v-for="category in categories" :key="category" :label="category" :value="category" />
            </el-select>
          </el-form-item>
          <el-form-item label="课程">
            <el-input v-model="form.course" />
          </el-form-item>
        </div>
        <div class="form-row">
          <el-form-item label="学校">
            <el-input v-model="form.school" placeholder="可选" />
          </el-form-item>
          <el-form-item label="年份">
            <el-input v-model="form.year" placeholder="可选，例如 2024" />
          </el-form-item>
        </div>
        <el-form-item label="文件">
          <div class="file-picker">
            <el-button @click="fileInput?.click()">选择文件</el-button>
            <span>{{ selectedFile?.name || '支持 pdf / doc / docx / png / jpg / jpeg / webp，最大 50MB' }}</span>
            <input ref="fileInput" class="file-input" type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp" @change="handleFileSelect" />
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="uploading" :disabled="!canSubmit" @click="submitMaterial">保存资料</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import EmptyState from '@/components/EmptyState.vue'
import { materialService } from '@/services/materialService'
import { getTempFileUrls, uploadMaterialFile, validateMaterialFile } from '@/services/storageService'
import { useUserStore } from '@/stores/userStore'
import type { Material, MaterialCategory } from '@/types/models'

const categories: MaterialCategory[] = ['往年试卷', '复习笔记', '课程讲义', '题型整理', '其他']
const userStore = useUserStore()
const materials = ref<Material[]>([])
const dialogVisible = ref(false)
const uploading = ref(false)
const downloadingId = ref('')
const fileInput = ref<HTMLInputElement | null>(null)
const selectedFile = ref<File | null>(null)

const filters = reactive({
  keyword: '',
  category: '',
  course: '',
  sortBy: 'latest',
})

const form = reactive({
  title: '',
  description: '',
  category: '复习笔记' as MaterialCategory,
  course: '线性代数',
  school: '',
  year: '',
})

const canSubmit = computed(() => Boolean(form.title.trim() && form.category && form.course.trim() && selectedFile.value))

onMounted(async () => {
  await userStore.loadCurrentUser()
  await loadMaterials()
})

async function loadMaterials() {
  materials.value = await materialService.listMaterials(filters.keyword, filters.category, filters.course, filters.sortBy)
}

function handleFileSelect(event: Event) {
  const input = event.target as HTMLInputElement
  selectedFile.value = input.files?.[0] || null
}

function resetForm() {
  form.title = ''
  form.description = ''
  form.category = '复习笔记'
  form.course = '线性代数'
  form.school = ''
  form.year = ''
  selectedFile.value = null
  if (fileInput.value) fileInput.value.value = ''
}

async function submitMaterial() {
  if (!selectedFile.value) return
  uploading.value = true
  try {
    validateMaterialFile(selectedFile.value)
    const userId = userStore.currentUser?._id || 'guest'
    const uploaded = await uploadMaterialFile(selectedFile.value, userId)
    await materialService.createMaterial({
      ...form,
      title: form.title.trim(),
      fileID: uploaded.fileID,
      fileUrl: uploaded.url,
      fileName: selectedFile.value.name,
      fileType: selectedFile.value.type || selectedFile.value.name.split('.').pop() || '',
      fileSize: selectedFile.value.size,
    })
    ElMessage.success('资料已上传')
    dialogVisible.value = false
    resetForm()
    await loadMaterials()
  } catch (error) {
    console.error('[MaterialsView] upload material failed', error)
    ElMessage.error(error instanceof Error ? error.message : '资料保存失败，请检查网络或云函数日志')
  } finally {
    uploading.value = false
  }
}

async function downloadMaterial(material: Material) {
  downloadingId.value = material._id
  try {
    const urls: Record<string, string> = material.fileUrl ? {} : await getTempFileUrls([material.fileID])
    const url = material.fileUrl || urls[material.fileID] || material.fileID
    window.open(url, '_blank', 'noopener,noreferrer')
    await materialService.incrementMaterialDownloadCount(material._id)
    await loadMaterials()
  } catch (error) {
    console.error('[MaterialsView] download material failed', error)
    ElMessage.error('资料下载失败，请稍后重试')
  } finally {
    downloadingId.value = ''
  }
}

function formatSize(size: number) {
  if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`
  if (size >= 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${size || 0} B`
}

function formatDate(value: string) {
  return value ? new Date(value).toLocaleDateString() : ''
}
</script>

<style scoped>
.toolbar {
  display: grid;
  grid-template-columns: minmax(220px, 1fr) 140px 160px 150px;
  gap: 12px;
  padding: 16px;
  margin-bottom: 18px;
}

.material-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 16px;
}

.material-card {
  padding: 18px;
}

.material-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.material-head h2,
.material-head p,
.notice {
  margin: 0;
}

.material-head h2 {
  font-size: 18px;
  color: #102a43;
}

.material-head p {
  margin-top: 8px;
  color: #61758a;
  line-height: 1.6;
}

dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px 16px;
  margin: 16px 0;
}

dt,
dd {
  margin: 0;
}

dt {
  color: #8495a7;
  font-size: 12px;
}

dd {
  margin-top: 4px;
  color: #31475d;
}

.material-actions,
.file-picker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.material-actions span,
.file-picker span,
.notice {
  color: #7a8da0;
  font-size: 13px;
}

.notice {
  margin-top: 20px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.file-picker {
  width: 100%;
  justify-content: flex-start;
}

.file-input {
  display: none;
}

@media (max-width: 780px) {
  .toolbar,
  .form-row {
    grid-template-columns: 1fr;
  }
}
</style>
