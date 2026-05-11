<template>
  <div class="home">
    <section class="hero">
      <div class="hero-content">
        <h1>线性代数学习助手</h1>
        <p>创建、整理、共享你的线性代数题型库，把“大类、题型、小技巧”和每一道题真正连起来。</p>
        <div class="hero-actions">
          <el-button type="primary" size="large" @click="$router.push('/my-banks')">进入我的题库</el-button>
          <el-button size="large" @click="$router.push('/public-banks')">浏览公开题库</el-button>
          <el-button size="large" @click="createDialogVisible = true">新建题库</el-button>
        </div>
      </div>
    </section>

    <section class="feature-grid">
      <article v-for="feature in features" :key="feature.title" class="feature-card content-card">
        <el-icon size="28"><component :is="feature.icon" /></el-icon>
        <h2>{{ feature.title }}</h2>
        <p>{{ feature.description }}</p>
      </article>
    </section>

    <BankFormDialog v-model="createDialogVisible" @submit="createBank" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { Collection, EditPen, Share, Search, Cpu } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import BankFormDialog from '@/components/BankFormDialog.vue'
import { bankService } from '@/services/bankService'
import type { BankInput } from '@/types/models'

const router = useRouter()
const createDialogVisible = ref(false)

const features = [
  { title: '自定义题库结构', description: '按大类、题型、小技巧整理知识脉络。', icon: Collection },
  { title: '添加题目和解析', description: '记录题目正文、思路、详细解析和来源。', icon: EditPen },
  { title: '公开/私有题库', description: '个人复习或共享给同学都能覆盖。', icon: Share },
  { title: '题目标签搜索', description: '通过标签、来源和关键词快速找题。', icon: Search },
  { title: '后续 AI 能力', description: '预留解答、题型识别和相似题推荐接口。', icon: Cpu },
]

async function createBank(input: BankInput) {
  const bank = await bankService.createBank(input)
  createDialogVisible.value = false
  ElMessage.success('题库已创建')
  router.push(`/bank/${bank._id}/edit`)
}
</script>

<style scoped>
.home {
  width: min(1180px, calc(100vw - 32px));
  margin: 0 auto;
  padding: 34px 0 48px;
}

.hero {
  min-height: 330px;
  display: flex;
  align-items: center;
  padding: 48px;
  border-radius: 8px;
  background:
    linear-gradient(120deg, rgba(22, 119, 255, 0.86), rgba(18, 184, 134, 0.8)),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='900' height='420' viewBox='0 0 900 420'%3E%3Cg fill='none' stroke='rgba(255,255,255,.25)' stroke-width='2'%3E%3Cpath d='M80 310 240 120l160 150 170-210 250 280'/%3E%3Ccircle cx='240' cy='120' r='8' fill='white'/%3E%3Ccircle cx='400' cy='270' r='8' fill='white'/%3E%3Ccircle cx='570' cy='60' r='8' fill='white'/%3E%3C/g%3E%3C/svg%3E");
  background-size: cover;
  color: #fff;
}

.hero-content {
  max-width: 700px;
}

h1 {
  margin: 0;
  font-size: 48px;
  line-height: 1.15;
  letter-spacing: 0;
}

.hero p {
  margin: 18px 0 0;
  max-width: 620px;
  font-size: 18px;
  line-height: 1.75;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 30px;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 16px;
  margin-top: 18px;
}

.feature-card {
  padding: 20px;
}

.feature-card :deep(.el-icon) {
  color: #1f8ef1;
}

.feature-card h2 {
  margin: 12px 0 8px;
  font-size: 18px;
  color: #102a43;
}

.feature-card p {
  margin: 0;
  color: #61758a;
  line-height: 1.6;
}

@media (max-width: 760px) {
  .hero {
    padding: 32px 22px;
  }

  h1 {
    font-size: 34px;
  }
}
</style>
