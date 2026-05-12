<template>
  <div class="page">
    <header class="page-header">
      <div>
        <h1 class="page-title">我的题库</h1>
        <p class="page-subtitle">管理你创建的线性代数题型库。</p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreate">新建题库</el-button>
    </header>

    <div v-if="banks.length" class="card-grid">
      <BankCard
        v-for="bank in banks"
        :key="bank._id"
        :bank="bank"
        editable
        @view="router.push(`/bank/${bank._id}`)"
        @manage="openEdit"
        @edit="router.push(`/bank/${bank._id}/edit`)"
        @delete="deleteBank"
      />
    </div>
    <EmptyState v-else title="还没有自己的题库" description="从一个期末题型库开始，慢慢整理出自己的方法地图。" />
    <BankFormDialog v-model="dialogVisible" :bank="editingBank" :saving="saving" @submit="saveBank" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import BankCard from '@/components/BankCard.vue'
import BankFormDialog from '@/components/BankFormDialog.vue'
import EmptyState from '@/components/EmptyState.vue'
import { bankService } from '@/services/bankService'
import type { Bank, BankInput } from '@/types/models'

const router = useRouter()
const banks = ref<Bank[]>([])
const dialogVisible = ref(false)
const editingBank = ref<Bank | null>(null)
const saving = ref(false)

onMounted(loadBanks)

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : '云函数调用失败，请查看控制台日志'
}

async function loadBanks() {
  try {
    banks.value = await bankService.listMyBanks()
  } catch (error) {
    console.error('[MyBanksView] load banks failed', error)
    ElMessage.error(`加载失败：${errorMessage(error)}`)
  }
}

function openCreate() {
  editingBank.value = null
  dialogVisible.value = true
}

function openEdit(bank: Bank) {
  editingBank.value = bank
  dialogVisible.value = true
}

async function saveBank(input: BankInput) {
  saving.value = true
  try {
    if (editingBank.value) {
      await bankService.updateBank(editingBank.value._id, input)
      ElMessage.success('题库已更新')
    } else {
      const bank = await bankService.createBank(input)
      ElMessage.success('题库已创建')
      router.push(`/bank/${bank._id}/edit`)
    }
    dialogVisible.value = false
    await loadBanks()
  } catch (error) {
    console.error('[MyBanksView] save bank failed', error)
    ElMessage.error(`保存失败：${errorMessage(error)}`)
  } finally {
    saving.value = false
  }
}

async function deleteBank(bank: Bank) {
  await ElMessageBox.confirm(`确定删除「${bank.title}」吗？其中的结构和题目也会被删除。`, '删除题库', {
    type: 'warning',
  })
  await bankService.deleteBank(bank._id)
  ElMessage.success('题库已删除')
  await loadBanks()
}
</script>
