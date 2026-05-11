export type Visibility = 'private' | 'class' | 'public'
export type NodeType = '大类' | '题型' | '小技巧' | '其他'
export type Difficulty = '基础' | '中等' | '困难'

export interface User {
  _id: string
  nickname: string
  school?: string
  major?: string
  classId?: string | null
  className?: string | null
  avatarUrl?: string
  createdAt: string
  updatedAt: string
}

export interface Bank {
  _id: string
  title: string
  description: string
  course: string
  school?: string
  authorId: string
  authorName: string
  visibility: Visibility
  classId?: string | null
  className?: string | null
  originalBankId?: string | null
  originalAuthorName?: string | null
  createdFromTemplate?: boolean
  templateId?: string | null
  questionCount: number
  favoriteCount: number
  viewCount: number
  copyCount: number
  tags: string[]
  createdAt: string
  updatedAt: string
}

export interface BankNode {
  _id: string
  bankId: string
  parentId: string | null
  nodeName: string
  nodeType: NodeType
  description?: string
  order: number
  createdAt: string
  updatedAt: string
}

export interface Question {
  _id: string
  bankId: string
  nodeId: string
  title: string
  questionText: string
  idea: string
  answerText: string
  tags: string[]
  difficulty: Difficulty
  source: string
  images: string[]
  createdAt: string
  updatedAt: string
}

export interface Favorite {
  _id: string
  userId: string
  targetType: 'bank'
  targetId: string
  createdAt: string
}

export interface BankDetail {
  bank: Bank
  nodes: BankNode[]
  questions: Question[]
}

export interface SearchResult {
  question: Question
  bank: Bank
  node?: BankNode
}

export type BankInput = Pick<Bank, 'title' | 'description' | 'course' | 'school' | 'visibility'> & {
  templateId?: string | null
  createdFromTemplate?: boolean
}

export type NodeInput = Pick<BankNode, 'bankId' | 'parentId' | 'nodeName' | 'nodeType' | 'description' | 'order'>

export type QuestionInput = Pick<
  Question,
  'bankId' | 'nodeId' | 'title' | 'questionText' | 'idea' | 'answerText' | 'tags' | 'difficulty' | 'source'
>
