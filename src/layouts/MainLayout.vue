<template>
  <el-container class="app-shell">
    <el-header class="app-header">
      <RouterLink class="brand" to="/">
        <span class="brand-mark">LA</span>
        <span>线性代数学习助手</span>
      </RouterLink>
      <nav class="nav">
        <RouterLink to="/my-banks">我的题库</RouterLink>
        <RouterLink to="/public-banks">公开题库</RouterLink>
        <RouterLink to="/materials">公开资料</RouterLink>
        <RouterLink to="/import-bank">题库导入</RouterLink>
        <RouterLink to="/search">题目搜索</RouterLink>
        <RouterLink to="/ai-assistant">AI 助手</RouterLink>
      </nav>
      <div class="account-area">
        <el-tag v-if="userStore.isGuest" type="info" effect="light">游客</el-tag>
        <RouterLink v-if="userStore.isGuest" class="login-link" to="/login">注册/登录</RouterLink>
        <el-dropdown v-else trigger="click" @command="handleCommand">
          <button class="user-pill" type="button">
            <el-icon><User /></el-icon>
            <span>{{ userStore.displayName }}</span>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="profile">用户中心</el-dropdown-item>
              <el-dropdown-item command="banks">我的题库</el-dropdown-item>
              <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <RouterLink v-if="userStore.isGuest" class="user-pill" to="/profile">
          <el-icon><User /></el-icon>
          <span>{{ userStore.currentUser?.nickname || '设置昵称' }}</span>
        </RouterLink>
      </div>
    </el-header>
    <el-main class="app-main">
      <RouterView />
    </el-main>
  </el-container>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { User } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/userStore'

const router = useRouter()
const userStore = useUserStore()

onMounted(() => {
  userStore.loadCurrentUser()
})

async function handleCommand(command: string) {
  if (command === 'profile') router.push('/profile')
  if (command === 'banks') router.push('/my-banks')
  if (command === 'logout') {
    try {
      await userStore.logout()
      ElMessage.success('已退出登录，当前为游客模式')
      router.push('/')
    } catch (error) {
      console.error('[MainLayout] logout failed', error)
      ElMessage.error(error instanceof Error ? error.message : '退出登录失败')
    }
  }
}
</script>

<style scoped>
.app-shell {
  min-height: 100vh;
}

.app-header {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  align-items: center;
  gap: 24px;
  height: 64px;
  padding: 0 28px;
  border-bottom: 1px solid #e4edf5;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  color: #102a43;
  white-space: nowrap;
}

.brand-mark {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: #1f8ef1;
  color: #fff;
}

.nav {
  display: flex;
  align-items: center;
  gap: 18px;
  flex: 1;
  font-size: 14px;
  color: #50657a;
}

.nav a.router-link-active {
  color: #1f8ef1;
  font-weight: 700;
}

.account-area {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.login-link,
.user-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: 0;
  border-radius: 999px;
  background: #eef6ff;
  color: #1f5f99;
  white-space: nowrap;
  cursor: pointer;
}

.app-main {
  padding: 0;
}

@media (max-width: 820px) {
  .app-header {
    height: auto;
    align-items: flex-start;
    flex-direction: column;
    padding: 14px;
    gap: 12px;
  }

  .nav {
    width: 100%;
    overflow-x: auto;
  }
}
</style>


