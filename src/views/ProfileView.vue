<template>
  <div class="page profile-page">
    <header class="page-header">
      <div>
        <h1 class="page-title">用户中心</h1>
        <p class="page-subtitle">管理昵称、学校、专业和班级信息。</p>
      </div>
    </header>

    <section class="content-card profile-card">
      <div class="identity">
        <el-tag :type="userStore.isGuest ? 'info' : 'success'">
          {{ userStore.isGuest ? '游客' : '邮箱账号' }}
        </el-tag>
        <span class="muted">UID：{{ userStore.currentUser?._id || '-' }}</span>
        <span v-if="userStore.currentUser?.email" class="muted">邮箱：{{ userStore.currentUser.email }}</span>
      </div>

      <el-alert
        v-if="userStore.isGuest"
        type="info"
        show-icon
        :closable="false"
        title="使用邮箱验证码登录后，可以跨设备保存题库，系统会尝试迁移当前游客题库。"
      />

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
        <el-form-item label="班级名称">
          <el-input v-model="form.className" />
        </el-form-item>
        <el-button type="primary" :loading="saving" :disabled="!form.nickname.trim()" @click="save">保存资料</el-button>
      </el-form>

      <div class="profile-actions">
        <el-button v-if="userStore.isGuest" type="success" @click="router.push('/login')">邮箱验证码登录 / 注册</el-button>
        <el-button v-else type="danger" plain :loading="loggingOut" @click="handleLogout">退出登录</el-button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/userStore'

const router = useRouter()
const userStore = useUserStore()
const saving = ref(false)
const loggingOut = ref(false)
const form = reactive({
  nickname: '',
  school: '',
  major: '',
  className: '',
})

onMounted(load)

async function load() {
  await userStore.loadCurrentUser()
  form.nickname = userStore.currentUser?.nickname || ''
  form.school = userStore.currentUser?.school || ''
  form.major = userStore.currentUser?.major || ''
  form.className = userStore.currentUser?.className || ''
}

async function save() {
  saving.value = true
  try {
    await userStore.saveProfile({ ...form, nickname: form.nickname.trim() })
    ElMessage.success('用户资料已保存')
  } catch (error) {
    console.error('[ProfileView] save profile failed', error)
    ElMessage.error(error instanceof Error ? `用户资料保存失败：${error.message}` : '用户资料保存失败')
  } finally {
    saving.value = false
  }
}

async function handleLogout() {
  loggingOut.value = true
  try {
    await userStore.logout()
    ElMessage.success('已退出登录，当前为游客模式')
    await load()
  } catch (error) {
    console.error('[ProfileView] logout failed', error)
    ElMessage.error(error instanceof Error ? `退出登录失败：${error.message}` : '退出登录失败')
  } finally {
    loggingOut.value = false
  }
}
</script>

<style scoped>
.profile-card {
  display: grid;
  gap: 18px;
  max-width: 620px;
  padding: 22px;
}

.identity,
.profile-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}
</style>
