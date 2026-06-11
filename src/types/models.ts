export type Visibility = 'private' | 'class' | 'public'
export type NodeType = '大类' | '题型' | '小技巧' | '其他'
export type Difficulty = '基础' | '中等' | '困难'
export type LoginType = 'anonymous' | 'email' | 'unknown'
export type ContentFormat = 'plain' | 'markdown'
export type MaterialCategory = '往年试卷' | '复习笔记' | '课程讲义' | '题型整理' | '其他'

export interface User {
  _id: string
  uid?: string
  nickname: string
  email?: string
  loginType?: LoginType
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

export interface QuestionImage {
  fileID: string
  url?: string
  name: string
  size: number
  type: string
  createdAt: string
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
  images: QuestionImage[]
  isFeatured?: boolean
  featuredReason?: string
  featuredAt?: string | null
  contentFormat?: ContentFormat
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

export interface Material {
  _id: string
  title: string
  description: string
  category: MaterialCategory
  course: string
  school?: string
  year?: string
  fileID: string
  fileUrl?: string
  fileName: string
  fileType: string
  fileSize: number
  uploaderId: string
  uploaderName: string
  downloadCount: number
  createdAt: string
  updatedAt: string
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

export interface FeaturedQuestion {
  question: Question
  bank: Bank
  node?: BankNode
}


export interface ParsedImportBankInfo {
  title: string
  description: string
  course: string
  school?: string
  visibility: 'private' | 'public'
}

export interface ParsedImportNode {
  tempId: string
  parentTempId: string | null
  nodeName: string
  nodeType: NodeType
  order: number
}

export interface ParsedImportQuestion {
  tempId: string
  nodeTempId: string
  title: string
  questionText: string
  idea: string
  answerText: string
  tags: string[]
  difficulty: Difficulty
  source: string
}

export interface ParsedBankImport {
  bank: ParsedImportBankInfo
  nodes: ParsedImportNode[]
  questions: ParsedImportQuestion[]
  warnings?: string[]
}
export type BankInput = Pick<Bank, 'title' | 'description' | 'course' | 'school' | 'visibility'> & {
  templateId?: string | null
  createdFromTemplate?: boolean
}

export type NodeInput = Pick<BankNode, 'bankId' | 'parentId' | 'nodeName' | 'nodeType' | 'description' | 'order'>

export type QuestionInput = Pick<
  Question,
  | 'bankId'
  | 'nodeId'
  | 'title'
  | 'questionText'
  | 'idea'
  | 'answerText'
  | 'tags'
  | 'difficulty'
  | 'source'
  | 'images'
  | 'isFeatured'
  | 'featuredReason'
  | 'featuredAt'
  | 'contentFormat'
>

export type MaterialInput = Pick<
  Material,
  | 'title'
  | 'description'
  | 'category'
  | 'course'
  | 'school'
  | 'year'
  | 'fileID'
  | 'fileUrl'
  | 'fileName'
  | 'fileType'
  | 'fileSize'
>

