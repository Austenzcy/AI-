import { bankTemplates, type BankTemplateNode } from '@/data/bankTemplates'
import type {
  Bank,
  BankDetail,
  BankInput,
  BankNode,
  Favorite,
  FeaturedQuestion,
  Material,
  MaterialInput,
  NodeInput,
  Question,
  QuestionImage,
  QuestionInput,
  ParsedBankImport,
  SearchResult,
  User,
} from '@/types/models'
import { createId } from '@/utils/id'
import { nowIso } from '@/utils/time'
import { collectDescendantIds } from '@/utils/tree'

interface LocalDb {
  users: User[]
  banks: Bank[]
  nodes: BankNode[]
  questions: Question[]
  favorites: Favorite[]
  materials: Material[]
}

const DB_KEY = 'la_assistant_db'
const USER_KEY = 'la_assistant_current_user_id'

function readDb(): LocalDb {
  const raw = localStorage.getItem(DB_KEY)
  const db = raw ? (JSON.parse(raw) as Partial<LocalDb>) : seedDb()
  const migrated = migrateDb(db)
  writeDb(migrated)
  return migrated
}

function writeDb(db: LocalDb) {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
}

function migrateDb(db: Partial<LocalDb>): LocalDb {
  return {
    users: (db.users || []).map((user) => ({
      ...user,
      school: user.school || '',
      major: user.major || '',
      classId: user.classId ?? null,
      className: user.className ?? '',
      avatarUrl: user.avatarUrl || '',
    })),
    banks: (db.banks || []).map(normalizeBank),
    nodes: db.nodes || [],
    questions: (db.questions || []).map(normalizeQuestion),
    favorites: db.favorites || [],
    materials: db.materials || [],
  }
}

function normalizeBank(bank: Bank): Bank {
  return {
    ...bank,
    visibility: bank.visibility === 'public' ? 'public' : bank.visibility === 'class' ? 'class' : 'private',
    classId: bank.classId ?? null,
    className: bank.className ?? null,
    originalBankId: bank.originalBankId ?? null,
    originalAuthorName: bank.originalAuthorName ?? null,
    createdFromTemplate: bank.createdFromTemplate ?? false,
    templateId: bank.templateId ?? null,
    favoriteCount: bank.favoriteCount ?? 0,
    viewCount: bank.viewCount ?? 0,
    copyCount: bank.copyCount ?? 0,
    tags: bank.tags || [],
  }
}

function normalizeImages(images: Array<QuestionImage | string> | undefined): QuestionImage[] {
  return (images || []).map((image) => {
    if (typeof image === 'string') {
      return {
        fileID: image,
        url: image,
        name: '题目图片',
        size: 0,
        type: '',
        createdAt: nowIso(),
      }
    }
    return {
      fileID: image.fileID,
      url: image.url || image.fileID,
      name: image.name || '题目图片',
      size: image.size || 0,
      type: image.type || '',
      createdAt: image.createdAt || nowIso(),
    }
  })
}

function normalizeQuestion(question: Question): Question {
  return {
    ...question,
    images: normalizeImages(question.images as unknown as Array<QuestionImage | string>),
    isFeatured: question.isFeatured ?? false,
    featuredReason: question.featuredReason || '',
    featuredAt: question.featuredAt ?? null,
    contentFormat: question.contentFormat || 'plain',
  }
}

function seedDb(): LocalDb {
  const time = nowIso()
  const authorId = 'demo_author'
  const bankId = 'bank_demo_public'
  const node1 = 'node_linear_system'
  const node2 = 'node_basic_solution'
  return {
    users: [
      {
        _id: authorId,
        nickname: '示例整理者',
        school: '示例大学',
        major: '数学类',
        classId: null,
        className: '线代学习小组',
        createdAt: time,
        updatedAt: time,
      },
    ],
    banks: [
      {
        _id: bankId,
        title: '线性代数期末题型库示例',
        description: '包含线性方程组、矩阵与秩、特征值等常见题型的示例题库。',
        course: '线性代数',
        school: '示例大学',
        authorId,
        authorName: '示例整理者',
        visibility: 'public',
        classId: null,
        className: null,
        originalBankId: null,
        originalAuthorName: null,
        createdFromTemplate: false,
        templateId: null,
        questionCount: 1,
        favoriteCount: 0,
        viewCount: 0,
        copyCount: 0,
        tags: ['基础解系', '线性方程组'],
        createdAt: time,
        updatedAt: time,
      },
    ],
    nodes: [
      {
        _id: node1,
        bankId,
        parentId: null,
        nodeName: '线性方程组',
        nodeType: '大类',
        description: '',
        order: 1,
        createdAt: time,
        updatedAt: time,
      },
      {
        _id: node2,
        bankId,
        parentId: node1,
        nodeName: '求基础解系',
        nodeType: '题型',
        description: '',
        order: 1,
        createdAt: time,
        updatedAt: time,
      },
    ],
    questions: [
      {
        _id: 'question_demo_1',
        bankId,
        nodeId: node2,
        title: '齐次线性方程组基础解系判断',
        questionText: '设 A 为 3x4 矩阵，r(A)=2，求 Ax=0 的基础解系中向量个数。',
        idea: '齐次方程组基础解系所含向量个数等于未知量个数减去系数矩阵的秩。',
        answerText: '未知量个数为 4，秩为 2，因此基础解系含 4-2=2 个线性无关解向量。',
        tags: ['基础解系', '秩'],
        difficulty: '基础',
        source: '自整理',
        images: [],
        isFeatured: true,
        featuredReason: '用一道小题把未知量个数、秩和基础解系个数的关系串起来。',
        featuredAt: time,
        contentFormat: 'plain',
        createdAt: time,
        updatedAt: time,
      },
    ],
    favorites: [],
    materials: [],
  }
}

function currentUserId() {
  let id = localStorage.getItem(USER_KEY)
  if (!id) {
    id = createId('user')
    localStorage.setItem(USER_KEY, id)
  }
  return id
}

function getOrCreateUser(db: LocalDb) {
  const id = currentUserId()
  let user = db.users.find((item) => item._id === id)
  if (!user) {
    const time = nowIso()
    user = {
      _id: id,
      nickname: `同学${id.slice(-4)}`,
      school: '',
      major: '',
      classId: null,
      className: '',
      avatarUrl: '',
      createdAt: time,
      updatedAt: time,
    }
    db.users.push(user)
    writeDb(db)
  }
  return user
}

function assertEditableBank(db: LocalDb, bankId: string) {
  const user = getOrCreateUser(db)
  const bank = db.banks.find((item) => item._id === bankId)
  if (!bank) throw new Error('题库不存在')
  if (bank.authorId !== user._id) throw new Error('只有作者可以编辑该题库')
  return { user, bank }
}

function canViewBank(db: LocalDb, bank: Bank) {
  const user = getOrCreateUser(db)
  return bank.visibility === 'public' || bank.authorId === user._id
}

function refreshBankMeta(db: LocalDb, bankId: string) {
  const bank = db.banks.find((item) => item._id === bankId)
  if (!bank) return
  const questions = db.questions.filter((question) => question.bankId === bankId)
  bank.questionCount = questions.length
  bank.tags = Array.from(new Set(questions.flatMap((question) => question.tags))).filter(Boolean)
  bank.updatedAt = nowIso()
}

function createTemplateNodes(db: LocalDb, bankId: string, nodes: BankTemplateNode[], parentId: string | null = null) {
  const time = nowIso()
  nodes.forEach((templateNode, index) => {
    const nodeId = createId('node')
    db.nodes.push({
      _id: nodeId,
      bankId,
      parentId,
      nodeName: templateNode.nodeName,
      nodeType: templateNode.nodeType,
      description: templateNode.description || '',
      order: index + 1,
      createdAt: time,
      updatedAt: time,
    })
    if (templateNode.children?.length) {
      createTemplateNodes(db, bankId, templateNode.children, nodeId)
    }
  })
}

function normalizeKeyword(keyword: string) {
  return keyword.trim().toLowerCase()
}

function bankMatches(bank: Bank, keyword: string) {
  const target = [bank.title, bank.description, bank.course, bank.school, bank.authorName, bank.tags.join(' ')].join(' ')
  return target.toLowerCase().includes(keyword)
}

function questionMatches(question: Question, keyword: string) {
  const target = [
    question.title,
    question.questionText,
    question.idea,
    question.answerText,
    question.source,
    question.tags.join(' '),
  ].join(' ')
  return target.toLowerCase().includes(keyword)
}

function sortPublicBanks(a: Bank, b: Bank) {
  return (
    b.favoriteCount - a.favoriteCount ||
    b.copyCount - a.copyCount ||
    b.updatedAt.localeCompare(a.updatedAt)
  )
}

export const localApi = {
  async getCurrentUser() {
    const db = readDb()
    return getOrCreateUser(db)
  },

  async upsertUserProfile(profile: Partial<User>) {
    const db = readDb()
    const user = getOrCreateUser(db)
    Object.assign(user, {
      nickname: profile.nickname?.trim() || user.nickname,
      school: profile.school || '',
      major: profile.major || '',
      classId: profile.classId ?? user.classId ?? null,
      className: profile.className || '',
      avatarUrl: profile.avatarUrl || '',
      updatedAt: nowIso(),
    })
    writeDb(db)
    return user
  },

  async migrateUserData(_oldUid?: string) {
    return { migrated: false, message: '本地模式不需要迁移用户数据' }
  },

  async listMyBanks() {
    const db = readDb()
    const user = getOrCreateUser(db)
    return db.banks
      .filter((bank) => bank.authorId === user._id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },

  async listPublicBanks(keyword = '') {
    const db = readDb()
    const key = normalizeKeyword(keyword)
    return db.banks
      .filter((bank) => bank.visibility === 'public' && (!key || bankMatches(bank, key)))
      .sort(sortPublicBanks)
  },

  async listFavoriteBankIds() {
    const db = readDb()
    const user = getOrCreateUser(db)
    return db.favorites
      .filter((favorite) => favorite.userId === user._id && favorite.targetType === 'bank')
      .map((favorite) => favorite.targetId)
  },

  async favoriteBank(bankId: string) {
    const db = readDb()
    const user = getOrCreateUser(db)
    const bank = db.banks.find((item) => item._id === bankId && item.visibility === 'public')
    if (!bank) throw new Error('只能收藏公开题库')
    const exists = db.favorites.some(
      (favorite) => favorite.userId === user._id && favorite.targetType === 'bank' && favorite.targetId === bankId,
    )
    if (!exists) {
      db.favorites.push({
        _id: createId('favorite'),
        userId: user._id,
        targetType: 'bank',
        targetId: bankId,
        createdAt: nowIso(),
      })
      bank.favoriteCount += 1
      writeDb(db)
    }
    return normalizeBank(bank)
  },

  async unfavoriteBank(bankId: string) {
    const db = readDb()
    const user = getOrCreateUser(db)
    const bank = db.banks.find((item) => item._id === bankId)
    const before = db.favorites.length
    db.favorites = db.favorites.filter(
      (favorite) => !(favorite.userId === user._id && favorite.targetType === 'bank' && favorite.targetId === bankId),
    )
    if (bank && db.favorites.length < before) {
      bank.favoriteCount = Math.max(0, bank.favoriteCount - 1)
    }
    writeDb(db)
    return bank ? normalizeBank(bank) : null
  },

  async getBankDetail(bankId: string): Promise<BankDetail> {
    const db = readDb()
    const bank = db.banks.find((item) => item._id === bankId)
    if (!bank || !canViewBank(db, bank)) throw new Error('题库不存在或无权访问')
    bank.viewCount += 1
    writeDb(db)
    return {
      bank,
      nodes: db.nodes.filter((node) => node.bankId === bankId).sort((a, b) => a.order - b.order),
      questions: db.questions.filter((question) => question.bankId === bankId),
    }
  },

  async createBank(input: BankInput) {
    const db = readDb()
    const user = getOrCreateUser(db)
    const time = nowIso()
    const template = input.templateId ? bankTemplates.find((item) => item.id === input.templateId) : null
    const bank: Bank = {
      _id: createId('bank'),
      title: input.title.trim(),
      description: input.description || '',
      course: input.course || '线性代数',
      school: input.school || '',
      authorId: user._id,
      authorName: user.nickname,
      visibility: input.visibility === 'public' ? 'public' : 'private',
      classId: null,
      className: null,
      originalBankId: null,
      originalAuthorName: null,
      createdFromTemplate: Boolean(template),
      templateId: template?.id || null,
      questionCount: 0,
      favoriteCount: 0,
      viewCount: 0,
      copyCount: 0,
      tags: [],
      createdAt: time,
      updatedAt: time,
    }
    db.banks.push(bank)
    if (template) createTemplateNodes(db, bank._id, template.nodes)
    writeDb(db)
    return bank
  },

  async updateBank(bankId: string, input: Partial<BankInput>) {
    const db = readDb()
    const { bank } = assertEditableBank(db, bankId)
    Object.assign(bank, {
      ...input,
      visibility: input.visibility === 'public' ? 'public' : bank.visibility === 'class' ? 'private' : input.visibility || bank.visibility,
      title: input.title?.trim() || bank.title,
      course: input.course || bank.course,
      updatedAt: nowIso(),
    })
    writeDb(db)
    return bank
  },

  async deleteBank(bankId: string) {
    const db = readDb()
    assertEditableBank(db, bankId)
    db.banks = db.banks.filter((bank) => bank._id !== bankId)
    db.nodes = db.nodes.filter((node) => node.bankId !== bankId)
    db.questions = db.questions.filter((question) => question.bankId !== bankId)
    db.favorites = db.favorites.filter((favorite) => favorite.targetId !== bankId)
    writeDb(db)
    return true
  },

  async createNode(input: NodeInput) {
    const db = readDb()
    assertEditableBank(db, input.bankId)
    const time = nowIso()
    const node: BankNode = {
      _id: createId('node'),
      bankId: input.bankId,
      parentId: input.parentId || null,
      nodeName: input.nodeName.trim(),
      nodeType: input.nodeType || '其他',
      description: input.description || '',
      order: input.order || 1,
      createdAt: time,
      updatedAt: time,
    }
    db.nodes.push(node)
    refreshBankMeta(db, input.bankId)
    writeDb(db)
    return node
  },

  async updateNode(nodeId: string, input: Partial<NodeInput>) {
    const db = readDb()
    const node = db.nodes.find((item) => item._id === nodeId)
    if (!node) throw new Error('节点不存在')
    assertEditableBank(db, node.bankId)
    Object.assign(node, {
      ...input,
      nodeName: input.nodeName?.trim() || node.nodeName,
      parentId: input.parentId === undefined ? node.parentId : input.parentId,
      updatedAt: nowIso(),
    })
    refreshBankMeta(db, node.bankId)
    writeDb(db)
    return node
  },

  async deleteNode(nodeId: string) {
    const db = readDb()
    const node = db.nodes.find((item) => item._id === nodeId)
    if (!node) throw new Error('节点不存在')
    assertEditableBank(db, node.bankId)
    const nodeIds = collectDescendantIds(db.nodes, nodeId)
    db.nodes = db.nodes.filter((item) => !nodeIds.includes(item._id))
    db.questions = db.questions.filter((question) => !nodeIds.includes(question.nodeId))
    refreshBankMeta(db, node.bankId)
    writeDb(db)
    return true
  },

  async createQuestion(input: QuestionInput) {
    const db = readDb()
    assertEditableBank(db, input.bankId)
    const time = nowIso()
    const question: Question = {
      _id: createId('question'),
      bankId: input.bankId,
      nodeId: input.nodeId,
      title: input.title.trim(),
      questionText: input.questionText || '',
      idea: input.idea || '',
      answerText: input.answerText || '',
      tags: input.tags || [],
      difficulty: input.difficulty || '基础',
      source: input.source || '',
      images: normalizeImages(input.images as unknown as Array<QuestionImage | string>),
      isFeatured: input.isFeatured ?? false,
      featuredReason: input.featuredReason || '',
      featuredAt: input.isFeatured ? input.featuredAt || time : null,
      contentFormat: input.contentFormat || 'plain',
      createdAt: time,
      updatedAt: time,
    }
    db.questions.push(question)
    refreshBankMeta(db, input.bankId)
    writeDb(db)
    return question
  },

  async updateQuestion(questionId: string, input: Partial<QuestionInput>) {
    const db = readDb()
    const question = db.questions.find((item) => item._id === questionId)
    if (!question) throw new Error('题目不存在')
    assertEditableBank(db, question.bankId)
    const willBeFeatured = input.isFeatured ?? question.isFeatured ?? false
    Object.assign(question, {
      ...input,
      title: input.title?.trim() || question.title,
      images:
        input.images === undefined
          ? question.images
          : normalizeImages(input.images as unknown as Array<QuestionImage | string>),
      isFeatured: willBeFeatured,
      featuredReason: input.featuredReason ?? question.featuredReason ?? '',
      featuredAt: willBeFeatured ? input.featuredAt || question.featuredAt || nowIso() : null,
      contentFormat: input.contentFormat || question.contentFormat || 'plain',
      updatedAt: nowIso(),
    })
    refreshBankMeta(db, question.bankId)
    writeDb(db)
    return question
  },

  async deleteQuestion(questionId: string) {
    const db = readDb()
    const question = db.questions.find((item) => item._id === questionId)
    if (!question) throw new Error('题目不存在')
    assertEditableBank(db, question.bankId)
    db.questions = db.questions.filter((item) => item._id !== questionId)
    refreshBankMeta(db, question.bankId)
    writeDb(db)
    return true
  },

  async copyPublicBank(bankId: string) {
    const db = readDb()
    const sourceBank = db.banks.find((bank) => bank._id === bankId && bank.visibility === 'public')
    if (!sourceBank) throw new Error('公开题库不存在')
    const user = getOrCreateUser(db)
    const time = nowIso()
    const newBankId = createId('bank')
    const nodeIdMap = new Map<string, string>()
    const sourceNodes = db.nodes.filter((node) => node.bankId === bankId)
    sourceNodes.forEach((node) => nodeIdMap.set(node._id, createId('node')))
    sourceBank.copyCount += 1

    const newBank: Bank = {
      ...sourceBank,
      _id: newBankId,
      title: `${sourceBank.title}（副本）`,
      authorId: user._id,
      authorName: user.nickname,
      visibility: 'private',
      classId: null,
      className: null,
      originalBankId: sourceBank._id,
      originalAuthorName: sourceBank.authorName,
      favoriteCount: 0,
      viewCount: 0,
      copyCount: 0,
      createdAt: time,
      updatedAt: time,
    }
    const newNodes = sourceNodes.map((node) => ({
      ...node,
      _id: nodeIdMap.get(node._id)!,
      bankId: newBankId,
      parentId: node.parentId ? nodeIdMap.get(node.parentId) || null : null,
      createdAt: time,
      updatedAt: time,
    }))
    const newQuestions = db.questions
      .filter((question) => question.bankId === bankId)
      .map((question) => ({
        ...question,
        _id: createId('question'),
        bankId: newBankId,
        nodeId: nodeIdMap.get(question.nodeId) || question.nodeId,
        createdAt: time,
        updatedAt: time,
      }))
    db.banks.push(newBank)
    db.nodes.push(...newNodes)
    db.questions.push(...newQuestions)
    refreshBankMeta(db, newBankId)
    writeDb(db)
    return newBank
  },

  async searchQuestions(keyword: string): Promise<SearchResult[]> {
    const db = readDb()
    const key = normalizeKeyword(keyword)
    const user = getOrCreateUser(db)
    const accessibleBanks = db.banks.filter((bank) => bank.visibility === 'public' || bank.authorId === user._id)
    const bankMap = new Map(accessibleBanks.map((bank) => [bank._id, bank]))
    const nodeMap = new Map(db.nodes.map((node) => [node._id, node]))
    return db.questions
      .filter((question) => bankMap.has(question.bankId) && (!key || questionMatches(question, key)))
      .map((question) => ({
        question,
        bank: bankMap.get(question.bankId)!,
        node: nodeMap.get(question.nodeId),
      }))
      .sort((a, b) => b.question.updatedAt.localeCompare(a.question.updatedAt))
  },

  async listFeaturedQuestions(): Promise<FeaturedQuestion[]> {
    const db = readDb()
    const publicBanks = db.banks.filter((bank) => bank.visibility === 'public')
    const bankMap = new Map(publicBanks.map((bank) => [bank._id, bank]))
    const nodeMap = new Map(db.nodes.map((node) => [node._id, node]))
    return db.questions
      .filter((question) => question.isFeatured && bankMap.has(question.bankId))
      .map((question) => ({
        question: normalizeQuestion(question),
        bank: bankMap.get(question.bankId)!,
        node: nodeMap.get(question.nodeId),
      }))
      .sort((a, b) =>
        String(b.question.featuredAt || b.question.updatedAt).localeCompare(String(a.question.featuredAt || a.question.updatedAt)),
      )
      .slice(0, 1)
  },

  async listMaterials(keyword = '', category = '', course = '', sortBy = 'latest') {
    const db = readDb()
    const key = normalizeKeyword(keyword)
    return db.materials
      .filter((material) => {
        const matchesKeyword =
          !key ||
          [material.title, material.description, material.course, material.school, material.year, material.fileName, material.uploaderName]
            .join(' ')
            .toLowerCase()
            .includes(key)
        return matchesKeyword && (!category || material.category === category) && (!course || material.course.includes(course))
      })
      .sort((a, b) =>
        sortBy === 'downloads'
          ? b.downloadCount - a.downloadCount || b.createdAt.localeCompare(a.createdAt)
          : b.createdAt.localeCompare(a.createdAt),
      )
  },

  async createMaterial(input: MaterialInput) {
    const db = readDb()
    const user = getOrCreateUser(db)
    const time = nowIso()
    const material: Material = {
      _id: createId('material'),
      title: input.title.trim(),
      description: input.description || '',
      category: input.category || '其他',
      course: input.course || '线性代数',
      school: input.school || '',
      year: input.year || '',
      fileID: input.fileID,
      fileUrl: input.fileUrl || input.fileID,
      fileName: input.fileName,
      fileType: input.fileType,
      fileSize: input.fileSize,
      uploaderId: user._id,
      uploaderName: user.nickname,
      downloadCount: 0,
      createdAt: time,
      updatedAt: time,
    }
    db.materials.push(material)
    writeDb(db)
    return material
  },

  async incrementMaterialDownloadCount(materialId: string) {
    const db = readDb()
    const material = db.materials.find((item) => item._id === materialId)
    if (!material) throw new Error('资料不存在')
    material.downloadCount += 1
    material.updatedAt = nowIso()
    writeDb(db)
    return material
  },

  async deleteMaterial(materialId: string) {
    const db = readDb()
    const user = getOrCreateUser(db)
    const material = db.materials.find((item) => item._id === materialId)
    if (!material) throw new Error('资料不存在')
    if (material.uploaderId !== user._id) throw new Error('只有上传者可以删除资料')
    db.materials = db.materials.filter((item) => item._id !== materialId)
    writeDb(db)
    return true
  },
  async parseDocxBankPreview(_fileID: string, fileName = '本地示例.docx'): Promise<ParsedBankImport> {
    const now = nowIso()
    return {
      bank: {
        title: fileName.replace(/\.docx$/i, '') || 'DOCX 导入题库示例',
        description: '本地模式示例预览。CloudBase 模式会解析真实 DOCX 文件。',
        course: '线性代数',
        school: '',
        visibility: 'private',
      },
      nodes: [
        { tempId: 'local-node-1', parentTempId: null, nodeName: 'L1 线性方程组', nodeType: '大类', order: 1 },
        { tempId: 'local-node-2', parentTempId: 'local-node-1', nodeName: 'B1 基础解系', nodeType: '题型', order: 1 },
      ],
      questions: [
        {
          tempId: `local-question-${now}`,
          nodeTempId: 'local-node-2',
          title: 'DOCX 导入示例题',
          questionText: '设 $r(A)=2$，求齐次线性方程组基础解系向量个数。',
          idea: '基础解系向量个数 = 未知量个数 - 秩。',
          answerText: '如果未知量个数为 4，则基础解系含 2 个向量。',
          tags: ['DOCX导入', '基础解系'],
          difficulty: '基础',
          source: '本地示例',
        },
      ],
      warnings: ['本地模式返回示例数据；真实 DOCX 解析请切换 CloudBase 模式。'],
    }
  },

  async confirmDocxBankImport(data: ParsedBankImport) {
    const db = readDb()
    const user = getOrCreateUser(db)
    const time = nowIso()
    const bankId = createId('bank')
    const bank: Bank = {
      _id: bankId,
      title: data.bank.title.trim(),
      description: data.bank.description || '',
      course: data.bank.course || '线性代数',
      school: data.bank.school || '',
      authorId: user._id,
      authorName: user.nickname,
      visibility: data.bank.visibility === 'public' ? 'public' : 'private',
      classId: null,
      className: null,
      originalBankId: null,
      originalAuthorName: null,
      createdFromTemplate: false,
      templateId: null,
      questionCount: 0,
      favoriteCount: 0,
      viewCount: 0,
      copyCount: 0,
      tags: [],
      createdAt: time,
      updatedAt: time,
    }
    db.banks.push(bank)
    const nodeMap = new Map<string, string>()
    data.nodes.forEach((node) => {
      const nodeId = createId('node')
      nodeMap.set(node.tempId, nodeId)
      db.nodes.push({
        _id: nodeId,
        bankId,
        parentId: node.parentTempId ? nodeMap.get(node.parentTempId) || null : null,
        nodeName: node.nodeName,
        nodeType: node.nodeType,
        description: '',
        order: node.order || 1,
        createdAt: time,
        updatedAt: time,
      })
    })
    data.questions.forEach((question) => {
      const nodeId = nodeMap.get(question.nodeTempId)
      if (!nodeId) return
      db.questions.push({
        _id: createId('question'),
        bankId,
        nodeId,
        title: question.title,
        questionText: question.questionText || '',
        idea: question.idea || '',
        answerText: question.answerText || '',
        tags: question.tags || [],
        difficulty: question.difficulty || '中等',
        source: question.source || 'DOCX导入',
        images: [],
        isFeatured: false,
        featuredReason: '',
        featuredAt: null,
        contentFormat: 'plain',
        createdAt: time,
        updatedAt: time,
      })
    })
    refreshBankMeta(db, bankId)
    writeDb(db)
    return { bankId }
  },
}




