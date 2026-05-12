<template>
  <el-dialog v-model="visible" :title="bank ? '编辑题库' : '新建题库'" width="620px" @closed="reset">
    <el-form label-position="top" :model="form">
      <el-form-item v-if="!bank" label="创建方式">
        <el-radio-group v-model="createMode">
          <el-radio-button label="blank">空白题库</el-radio-button>
          <el-radio-button label="template">从模板创建</el-radio-button>
        </el-radio-group>
      </el-form-item>

      <el-form-item v-if="!bank && createMode === 'template'" label="选择模板">
        <div class="template-list">
          <button
            v-for="template in bankTemplates"
            :key="template.id"
            type="button"
            class="template-card"
            :class="{ active: form.templateId === template.id }"
            @click="form.templateId = template.id"
          >
            <strong>{{ template.name }}</strong>
            <span>{{ template.description }}</span>
          </button>
        </div>
      </el-form-item>

      <el-form-item label="题库标题">
        <el-input v-model="form.title" placeholder="例如：线性代数期末题型库" />
      </el-form-item>
      <el-form-item label="题库简介">
        <el-input v-model="form.description" type="textarea" :rows="3" placeholder="简单写写这套题库适合谁使用" />
      </el-form-item>
      <el-form-item label="课程名称">
        <el-input v-model="form.course" />
      </el-form-item>
      <el-form-item label="学校">
        <el-input v-model="form.school" placeholder="可留空" />
      </el-form-item>
      <el-form-item label="公开方式">
        <el-radio-group v-model="form.visibility">
          <el-radio-button label="private">私有</el-radio-button>
          <el-radio-button label="class" disabled>班级内公开</el-radio-button>
          <el-radio-button label="public">公开</el-radio-button>
        </el-radio-group>
        <p class="form-hint">班级内公开即将支持，需要绑定班级；当前版本按私有处理。</p>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="saving" @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="saving" :disabled="submitDisabled" @click="submit">保存</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { bankTemplates } from '@/data/bankTemplates'
import type { Bank, BankInput } from '@/types/models'

const props = defineProps<{
  modelValue: boolean
  bank?: Bank | null
  saving?: boolean
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  submit: [input: BankInput]
}>()

const visible = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
})

const createMode = ref<'blank' | 'template'>('blank')
const form = reactive<BankInput>({
  title: '',
  description: '',
  course: '线性代数',
  school: '',
  visibility: 'private',
  templateId: null,
  createdFromTemplate: false,
})

const submitDisabled = computed(() => {
  if (props.saving) return true
  if (!form.title.trim()) return true
  return !props.bank && createMode.value === 'template' && !form.templateId
})

watch(
  () => props.bank,
  (bank) => {
    if (bank) {
      form.title = bank.title
      form.description = bank.description
      form.course = bank.course
      form.school = bank.school || ''
      form.visibility = bank.visibility === 'class' ? 'private' : bank.visibility
      form.templateId = bank.templateId || null
      form.createdFromTemplate = Boolean(bank.createdFromTemplate)
    } else {
      reset()
    }
  },
  { immediate: true },
)

watch(createMode, (mode) => {
  form.templateId = mode === 'template' ? bankTemplates[0]?.id || null : null
})

function reset() {
  if (!props.bank) {
    createMode.value = 'blank'
    form.title = ''
    form.description = ''
    form.course = '线性代数'
    form.school = ''
    form.visibility = 'private'
    form.templateId = null
    form.createdFromTemplate = false
  }
}

function submit() {
  const templateId = !props.bank && createMode.value === 'template' ? form.templateId : null
  emit('submit', {
    ...form,
    title: form.title.trim(),
    visibility: form.visibility === 'public' ? 'public' : 'private',
    templateId,
    createdFromTemplate: Boolean(templateId),
  })
}
</script>

<style scoped>
.template-list {
  display: grid;
  gap: 10px;
  width: 100%;
}

.template-card {
  display: grid;
  gap: 6px;
  width: 100%;
  padding: 12px 14px;
  border: 1px solid #d8e4ef;
  border-radius: 8px;
  background: #fff;
  color: #263238;
  text-align: left;
  cursor: pointer;
}

.template-card.active {
  border-color: #1f8ef1;
  background: #eef6ff;
}

.template-card span,
.form-hint {
  margin: 0;
  color: #7a8da0;
  font-size: 13px;
  line-height: 1.5;
}
</style>
