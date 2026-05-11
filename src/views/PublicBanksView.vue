<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">公开题库</h1>
        <p class="page-subtitle">浏览同学共享的线性代数题型库，也可以收藏或复制成自己的私有题库。</p>
      </div>
    </header>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        clearable
        placeholder="按标题、作者、标签、课程搜索"
        style="max-width: 420px"
        @keyup.enter="loadBanks"
      />
      <el-button type="primary" @click="loadBanks">搜索</el-button>
      <span class="sort-note">默认按收藏量、复制量、更新时间排序</span>
    </div>

    <div v-if="banks.length" class="card-grid">
      <BankCard
        v-for="bank in banks"
        :key="bank._id"
        :bank="bank"
        copyable
        favoriteable
        :favorited="favoriteIds.includes(bank._id)"
        @view="router.push(`/bank/${bank._id}`)"
        @copy="copyBank"
        @toggle-favorite="toggleFavorite"
      />
    </div>
    <EmptyState v-else title="暂时没有匹配的公开题库" description="可以先创建自己的题库，并设置为公开。" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import BankCard from '@/components/BankCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import { bankService } from '@/services/bankService'
import type { Bank } from '@/types/models'

const router = useRouter()
const banks = ref<Bank[]>([])
const favoriteIds = ref<string[]>([])
const keyword = ref('')

onMounted(loadBanks)

async function loadBanks() {
  const [bankList, favorites] = await Promise.all([bankService.listPublicBanks(keyword.value), bankService.listFavoriteBankIds()])
  banks.value = bankList
  favoriteIds.value = favorites
}

async function toggleFavorite(bank: Bank) {
  if (favoriteIds.value.includes(bank._id)) {
    await bankService.unfavoriteBank(bank._id)
    ElMessage.success('已取消收藏')
  } else {
    await bankService.favoriteBank(bank._id)
    ElMessage.success('已收藏')
  }
  await loadBanks()
}

async function copyBank(bank: Bank) {
  const copied = await bankService.copyPublicBank(bank._id)
  ElMessage.success('已复制到我的题库')
  await loadBanks()
  router.push(`/bank/${copied._id}/edit`)
}
</script>

<style scoped>
.sort-note {
  color: #7a8da0;
  font-size: 13px;
}
</style>
