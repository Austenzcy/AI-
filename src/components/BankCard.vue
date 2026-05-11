<template>
  <article class="bank-card content-card">
    <div class="bank-head">
      <div>
        <h3>{{ bank.title }}</h3>
        <p v-if="bank.authorName" class="author">作者：{{ bank.authorName }}</p>
      </div>
      <el-tag :type="visibilityType" effect="light">{{ visibilityLabel }}</el-tag>
    </div>
    <p class="description">{{ bank.description || '暂无简介' }}</p>
    <div class="meta">
      <span>{{ bank.course || '线性代数' }}</span>
      <span>{{ bank.questionCount }} 题</span>
      <span>收藏 {{ bank.favoriteCount || 0 }}</span>
      <span>复制 {{ bank.copyCount || 0 }}</span>
      <span>{{ formatDateTime(bank.createdAt) }}</span>
    </div>
    <div class="tag-list">
      <el-tag v-for="tag in bank.tags.slice(0, 5)" :key="tag" size="small">{{ tag }}</el-tag>
      <el-tag v-if="bank.tags.length > 5" size="small" type="info">+{{ bank.tags.length - 5 }}</el-tag>
    </div>
    <div class="actions">
      <el-button size="small" @click="$emit('view', bank)">查看题库</el-button>
      <el-button v-if="editable" size="small" @click="$emit('manage', bank)">题库信息</el-button>
      <el-button v-if="editable" size="small" type="primary" @click="$emit('edit', bank)">编辑题库</el-button>
      <el-button v-if="editable" size="small" type="danger" plain @click="$emit('delete', bank)">删除</el-button>
      <el-button
        v-if="favoriteable"
        size="small"
        :type="favorited ? 'warning' : 'default'"
        plain
        @click="$emit('toggleFavorite', bank)"
      >
        {{ favorited ? '取消收藏' : '收藏' }}
      </el-button>
      <el-button v-if="copyable" size="small" type="success" @click="$emit('copy', bank)">复制到我的题库</el-button>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Bank } from '@/types/models'
import { formatDateTime } from '@/utils/time'

const props = defineProps<{
  bank: Bank
  editable?: boolean
  copyable?: boolean
  favoriteable?: boolean
  favorited?: boolean
}>()

defineEmits<{
  view: [bank: Bank]
  edit: [bank: Bank]
  manage: [bank: Bank]
  delete: [bank: Bank]
  copy: [bank: Bank]
  toggleFavorite: [bank: Bank]
}>()

const visibilityLabel = computed(() => {
  if (props.bank.visibility === 'public') return '公开'
  if (props.bank.visibility === 'class') return '班级内公开'
  return '私有'
})

const visibilityType = computed(() => {
  if (props.bank.visibility === 'public') return 'success'
  if (props.bank.visibility === 'class') return 'warning'
  return 'info'
})
</script>

<style scoped>
.bank-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 18px;
}

.bank-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

h3 {
  margin: 0;
  font-size: 18px;
  color: #102a43;
}

.author {
  margin: 6px 0 0;
  color: #7a8da0;
  font-size: 13px;
}

.description {
  min-height: 44px;
  margin: 0;
  color: #5f7388;
  line-height: 1.6;
}

.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  color: #7a8da0;
  font-size: 13px;
}

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: auto;
}
</style>
