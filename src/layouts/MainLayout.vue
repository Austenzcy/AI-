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
        <RouterLink to="/search">题目搜索</RouterLink>
        <RouterLink to="/ai-assistant">AI 助手</RouterLink>
      </nav>
      <RouterLink class="user-pill" to="/profile">
        <el-icon><User /></el-icon>
        <span>{{ userStore.currentUser?.nickname || '设置昵称' }}</span>
      </RouterLink>
    </el-header>
    <el-main class="app-main">
      <RouterView />
    </el-main>
  </el-container>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { User } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/userStore'

const userStore = useUserStore()

onMounted(() => {
  userStore.loadCurrentUser()
})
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

.user-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: 999px;
  background: #eef6ff;
  color: #1f5f99;
  white-space: nowrap;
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
