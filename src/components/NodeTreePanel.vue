<template>
  <section class="panel">
    <div class="panel-head">
      <h2>题库结构</h2>
      <el-button v-if="editable" size="small" type="primary" :icon="Plus" @click="openCreate(null)">根节点</el-button>
    </div>
    <el-tree
      v-if="treeData.length"
      :data="treeData"
      node-key="_id"
      default-expand-all
      highlight-current
      :expand-on-click-node="false"
      @node-click="(data: TreeNode) => emit('select', data)"
    >
      <template #default="{ data }">
        <div class="tree-row">
          <span class="tree-label">{{ data.nodeName }}</span>
          <el-tag size="small" effect="plain">{{ data.nodeType }}</el-tag>
          <span v-if="editable" class="tree-actions">
            <el-button link size="small" @click.stop="openCreate(data)">新增</el-button>
            <el-button link size="small" @click.stop="openEdit(data)">改名</el-button>
            <el-button link size="small" type="danger" @click.stop="emit('delete', data)">删除</el-button>
          </span>
        </div>
      </template>
    </el-tree>
    <EmptyState v-else title="还没有结构节点" description="先创建一个大类，再往下整理题型和小技巧。" />

    <el-dialog v-model="dialogVisible" :title="editingNode ? '重命名节点' : '新增节点'" width="420px">
      <el-form label-position="top" :model="form">
        <el-form-item label="节点名称">
          <el-input v-model="form.nodeName" placeholder="例如：矩阵与秩" />
        </el-form-item>
        <el-form-item label="节点类型">
          <el-select v-model="form.nodeType" style="width: 100%">
            <el-option label="大类" value="大类" />
            <el-option label="题型" value="题型" />
            <el-option label="小技巧" value="小技巧" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.order" :min="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.description" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :disabled="!form.nodeName.trim()" @click="submit">保存</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import type { BankNode, NodeInput, NodeType } from '@/types/models'
import { buildNodeTree, type TreeNode } from '@/utils/tree'
import EmptyState from './EmptyState.vue'

const props = defineProps<{
  bankId: string
  nodes: BankNode[]
  editable?: boolean
}>()

const emit = defineEmits<{
  select: [node: BankNode]
  create: [input: NodeInput]
  update: [nodeId: string, input: Partial<NodeInput>]
  delete: [node: BankNode]
}>()

const treeData = computed(() => buildNodeTree(props.nodes))
const dialogVisible = ref(false)
const editingNode = ref<BankNode | null>(null)
const parentNode = ref<BankNode | null>(null)
const form = reactive({
  nodeName: '',
  nodeType: '大类' as NodeType,
  order: 1,
  description: '',
})

function openCreate(parent: BankNode | null) {
  editingNode.value = null
  parentNode.value = parent
  form.nodeName = ''
  form.nodeType = parent ? '题型' : '大类'
  form.order = props.nodes.filter((node) => node.parentId === (parent?._id || null)).length + 1
  form.description = ''
  dialogVisible.value = true
}

function openEdit(node: BankNode) {
  editingNode.value = node
  parentNode.value = null
  form.nodeName = node.nodeName
  form.nodeType = node.nodeType
  form.order = node.order
  form.description = node.description || ''
  dialogVisible.value = true
}

function submit() {
  if (editingNode.value) {
    emit('update', editingNode.value._id, { ...form, nodeName: form.nodeName.trim() })
  } else {
    emit('create', {
      bankId: props.bankId,
      parentId: parentNode.value?._id || null,
      ...form,
      nodeName: form.nodeName.trim(),
    })
  }
  dialogVisible.value = false
}
</script>

<style scoped>
.panel {
  height: 100%;
  padding: 14px;
  overflow: auto;
  border-right: 1px solid #e5edf5;
  background: #fff;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

h2 {
  margin: 0;
  font-size: 16px;
  color: #102a43;
}

.tree-row {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  width: 100%;
  min-height: 32px;
}

.tree-label {
  max-width: 130px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tree-actions {
  display: inline-flex;
  margin-left: auto;
}
</style>
