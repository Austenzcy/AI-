import type { BankNode } from '@/types/models'

export interface TreeNode extends BankNode {
  children: TreeNode[]
  label: string
}

export function buildNodeTree(nodes: BankNode[]): TreeNode[] {
  const ordered = [...nodes].sort((a, b) => a.order - b.order || a.createdAt.localeCompare(b.createdAt))
  const map = new Map<string, TreeNode>()
  ordered.forEach((node) => {
    map.set(node._id, { ...node, label: `${node.nodeType} · ${node.nodeName}`, children: [] })
  })

  const roots: TreeNode[] = []
  map.forEach((node) => {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node)
    } else {
      roots.push(node)
    }
  })
  return roots
}

export function collectDescendantIds(nodes: BankNode[], nodeId: string) {
  const result = new Set<string>([nodeId])
  let changed = true
  while (changed) {
    changed = false
    nodes.forEach((node) => {
      if (node.parentId && result.has(node.parentId) && !result.has(node._id)) {
        result.add(node._id)
        changed = true
      }
    })
  }
  return Array.from(result)
}
