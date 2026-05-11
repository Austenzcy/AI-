<template>
  <div class="page profile-page">
    <header class="page-header">
      <div>
        <h1 class="page-title">用户信息</h1>
        <p class="page-subtitle">第一版用昵称区分整理者，后续可以接入 CloudBase 身份认证。</p>
      </div>
    </header>
    <section class="content-card profile-card">
      <el-form label-position="top" :model="form">
        <el-form-item label="昵称">
          <el-input v-model="form.nickname" />
        </el-form-item>
        <el-form-item label="学校">
          <el-input v-model="form.school" />
        </el-form-item>
        <el-form-item label="专业">
          <el-input v-model="form.major" />
        </el-form-item>
        <el-form-item label="班级">
          <el-input v-model="form.className" />
        </el-form-item>
        <el-button type="primary" :disabled="!form.nickname.trim()" @click="save">保存信息</el-button>
      </el-form>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/userStore'

const userStore = useUserStore()
const form = reactive({
  nickname: '',
  school: '',
  major: '',
  className: '',
})

onMounted(async () => {
  await userStore.loadCurrentUser()
  form.nickname = userStore.currentUser?.nickname || ''
  form.school = userStore.currentUser?.school || ''
  form.major = userStore.currentUser?.major || ''
  form.className = userStore.currentUser?.className || ''
})

async function save() {
  await userStore.saveProfile({ ...form, nickname: form.nickname.trim() })
  ElMessage.success('用户信息已保存')
}
</script>

<style scoped>
.profile-card {
  max-width: 560px;
  padding: 22px;
}
</style>
