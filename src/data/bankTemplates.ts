import type { NodeType } from '@/types/models'

export interface BankTemplateNode {
  nodeName: string
  nodeType: NodeType
  description?: string
  children?: BankTemplateNode[]
}

export interface BankTemplate {
  id: string
  name: string
  description: string
  nodes: BankTemplateNode[]
}

export const bankTemplates: BankTemplate[] = [
  {
    id: 'linear-algebra-basic',
    name: '线性代数基础模板',
    description: '适合从课程章节出发整理基础题型。',
    nodes: [
      { nodeName: 'L1 线性方程组', nodeType: '大类' },
      { nodeName: 'L2 矩阵与秩', nodeType: '大类' },
      { nodeName: 'L3 特征值与特征向量', nodeType: '大类' },
      { nodeName: 'L4 相似矩阵与对角化', nodeType: '大类' },
    ],
  },
  {
    id: 'exam-review',
    name: '考试复习模板',
    description: '适合按复习阶段和题目用途归档。',
    nodes: [
      { nodeName: '基础计算题', nodeType: '大类' },
      { nodeName: '证明题', nodeType: '大类' },
      { nodeName: '综合题', nodeType: '大类' },
      { nodeName: '易错题', nodeType: '大类' },
    ],
  },
  {
    id: 'custom-type-bank',
    name: '自定义题型库模板',
    description: '提供“大类-题型-小技巧”的最小层级骨架。',
    nodes: [
      {
        nodeName: '大类一',
        nodeType: '大类',
        children: [
          {
            nodeName: '题型一',
            nodeType: '题型',
            children: [{ nodeName: '小技巧一', nodeType: '小技巧' }],
          },
        ],
      },
    ],
  },
]
