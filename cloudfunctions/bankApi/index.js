const cloudbase = require('@cloudbase/node-sdk')

const app = cloudbase.init({ env: cloudbase.SYMBOL_CURRENT_ENV })
const db = app.database()
const _ = db.command

const collections = {
  users: db.collection('users'),
  banks: db.collection('banks'),
  nodes: db.collection('bank_nodes'),
  questions: db.collection('questions'),
  favorites: db.collection('favorites'),
}

const bankTemplates = [
  {
    id: 'linear-algebra-basic',
    nodes: [
      { nodeName: 'L1 线性方程组', nodeType: '大类' },
      { nodeName: 'L2 矩阵与秩', nodeType: '大类' },
      { nodeName: 'L3 特征值与特征向量', nodeType: '大类' },
      { nodeName: 'L4 相似矩阵与对角化', nodeType: '大类' },
    ],
  },
  {
    id: 'exam-review',
    nodes: [
      { nodeName: '基础计算题', nodeType: '大类' },
      { nodeName: '证明题', nodeType: '大类' },
      { nodeName: '综合题', nodeType: '大类' },
      { nodeName: '易错题', nodeType: '大类' },
    ],
  },
  {
    id: 'custom-type-bank',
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

function ok(data) {
  return { success: true, data }
}

function fail(error) {
  return { success: false, message: error.message || String(error) }
}

function now() {
  return new Date()
}

function normalizeBank(bank) {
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

async function currentUser(context) {
  const id = context.OPENID || context.WX_OPENID || context.UNIONID || 'anonymous'
  const result = await collections.users.doc(id).get().catch(() => ({ data: [] }))
  if (result.data && result.data[0]) {
    const user = result.data[0]
    return {
      ...user,
      classId: user.classId ?? null,
      className: user.className ?? '',
    }
  }
  const time = now()
  const user = {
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
  await collections.users.add(user)
  return user
}

async function getBank(bankId) {
  const result = await collections.banks.doc(bankId).get()
  const bank = result.data && result.data[0]
  if (!bank) throw new Error('题库不存在')
  return normalizeBank(bank)
}

function canView(bank, user) {
  return bank.visibility === 'public' || bank.authorId === user._id
}

async function assertEditableBank(bankId, user) {
  const bank = await getBank(bankId)
  if (bank.authorId !== user._id) throw new Error('只有作者可以编辑该题库')
  return bank
}

async function refreshBankMeta(bankId) {
  const questions = (await collections.questions.where({ bankId }).get()).data || []
  const tags = Array.from(new Set(questions.flatMap((question) => question.tags || []))).filter(Boolean)
  await collections.banks.doc(bankId).update({
    questionCount: questions.length,
    tags,
    updatedAt: now(),
  })
}

async function createTemplateNodes(bankId, nodes, parentId = null) {
  const time = now()
  for (let index = 0; index < nodes.length; index += 1) {
    const templateNode = nodes[index]
    const result = await collections.nodes.add({
      bankId,
      parentId,
      nodeName: templateNode.nodeName,
      nodeType: templateNode.nodeType,
      description: templateNode.description || '',
      order: index + 1,
      createdAt: time,
      updatedAt: time,
    })
    if (templateNode.children && templateNode.children.length) {
      await createTemplateNodes(bankId, templateNode.children, result.id)
    }
  }
}

async function deleteNodesAndQuestions(bankId, nodeIds) {
  if (!nodeIds.length) return
  await collections.nodes.where({ bankId, _id: _.in(nodeIds) }).remove()
  await collections.questions.where({ bankId, nodeId: _.in(nodeIds) }).remove()
}

async function collectDescendantIds(bankId, nodeId) {
  const nodes = (await collections.nodes.where({ bankId }).get()).data || []
  const result = new Set([nodeId])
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

function sortPublicBanks(a, b) {
  return (
    (b.favoriteCount || 0) - (a.favoriteCount || 0) ||
    (b.copyCount || 0) - (a.copyCount || 0) ||
    String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
  )
}

exports.main = async (event, context) => {
  try {
    const action = event.action
    const payload = event.payload || {}
    const user = await currentUser(context)

    if (action === 'getCurrentUser') return ok(user)

    if (action === 'upsertUserProfile') {
      const profile = payload.profile || {}
      const data = {
        nickname: profile.nickname || user.nickname,
        school: profile.school || '',
        major: profile.major || '',
        classId: profile.classId ?? user.classId ?? null,
        className: profile.className || '',
        avatarUrl: profile.avatarUrl || '',
        updatedAt: now(),
      }
      await collections.users.doc(user._id).update(data)
      return ok({ ...user, ...data })
    }

    if (action === 'listMyBanks') {
      const data = (await collections.banks.where({ authorId: user._id }).orderBy('updatedAt', 'desc').get()).data || []
      return ok(data.map(normalizeBank))
    }

    if (action === 'listPublicBanks') {
      const keyword = String(payload.keyword || '').trim().toLowerCase()
      const banks = ((await collections.banks.where({ visibility: 'public' }).get()).data || []).map(normalizeBank)
      return ok(
        banks
          .filter((bank) => {
            if (!keyword) return true
            return [bank.title, bank.description, bank.course, bank.school, bank.authorName, (bank.tags || []).join(' ')]
              .join(' ')
              .toLowerCase()
              .includes(keyword)
          })
          .sort(sortPublicBanks),
      )
    }

    if (action === 'listFavoriteBankIds') {
      const favorites = (await collections.favorites.where({ userId: user._id, targetType: 'bank' }).get()).data || []
      return ok(favorites.map((favorite) => favorite.targetId))
    }

    if (action === 'favoriteBank') {
      const bank = await getBank(payload.bankId)
      if (bank.visibility !== 'public') throw new Error('只能收藏公开题库')
      const existed = (
        await collections.favorites.where({ userId: user._id, targetType: 'bank', targetId: bank._id }).get()
      ).data
      if (!existed || existed.length === 0) {
        await collections.favorites.add({
          userId: user._id,
          targetType: 'bank',
          targetId: bank._id,
          createdAt: now(),
        })
        await collections.banks.doc(bank._id).update({ favoriteCount: _.inc(1) })
      }
      return ok(await getBank(bank._id))
    }

    if (action === 'unfavoriteBank') {
      const favorites = (
        await collections.favorites.where({ userId: user._id, targetType: 'bank', targetId: payload.bankId }).get()
      ).data || []
      for (const favorite of favorites) {
        await collections.favorites.doc(favorite._id).remove()
      }
      const bank = await getBank(payload.bankId)
      if (favorites.length) {
        await collections.banks.doc(payload.bankId).update({ favoriteCount: Math.max(0, bank.favoriteCount - 1) })
      }
      return ok(await getBank(payload.bankId))
    }

    if (action === 'getBankDetail') {
      const bank = await getBank(payload.bankId)
      if (!canView(bank, user)) throw new Error('无权访问该题库')
      await collections.banks.doc(bank._id).update({ viewCount: _.inc(1) })
      const nodes = (await collections.nodes.where({ bankId: bank._id }).orderBy('order', 'asc').get()).data || []
      const questions = (await collections.questions.where({ bankId: bank._id }).get()).data || []
      return ok({ bank: await getBank(bank._id), nodes, questions })
    }

    if (action === 'createBank') {
      const input = payload.input || {}
      const template = input.templateId ? bankTemplates.find((item) => item.id === input.templateId) : null
      const time = now()
      const bank = {
        title: input.title,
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
        templateId: template ? template.id : null,
        questionCount: 0,
        favoriteCount: 0,
        viewCount: 0,
        copyCount: 0,
        tags: [],
        createdAt: time,
        updatedAt: time,
      }
      const result = await collections.banks.add(bank)
      if (template) await createTemplateNodes(result.id, template.nodes)
      return ok({ ...bank, _id: result.id })
    }

    if (action === 'updateBank') {
      await assertEditableBank(payload.bankId, user)
      const input = payload.input || {}
      await collections.banks.doc(payload.bankId).update({
        ...input,
        visibility: input.visibility === 'public' ? 'public' : 'private',
        updatedAt: now(),
      })
      return ok(await getBank(payload.bankId))
    }

    if (action === 'deleteBank') {
      await assertEditableBank(payload.bankId, user)
      await collections.banks.doc(payload.bankId).remove()
      await collections.nodes.where({ bankId: payload.bankId }).remove()
      await collections.questions.where({ bankId: payload.bankId }).remove()
      await collections.favorites.where({ targetType: 'bank', targetId: payload.bankId }).remove()
      return ok(true)
    }

    if (action === 'createNode') {
      const input = payload.input || {}
      await assertEditableBank(input.bankId, user)
      const time = now()
      const node = {
        bankId: input.bankId,
        parentId: input.parentId || null,
        nodeName: input.nodeName,
        nodeType: input.nodeType || '其他',
        description: input.description || '',
        order: input.order || 1,
        createdAt: time,
        updatedAt: time,
      }
      const result = await collections.nodes.add(node)
      await refreshBankMeta(input.bankId)
      return ok({ ...node, _id: result.id })
    }

    if (action === 'updateNode') {
      const node = (await collections.nodes.doc(payload.nodeId).get()).data[0]
      if (!node) throw new Error('节点不存在')
      await assertEditableBank(node.bankId, user)
      await collections.nodes.doc(payload.nodeId).update({ ...(payload.input || {}), updatedAt: now() })
      await refreshBankMeta(node.bankId)
      return ok(true)
    }

    if (action === 'deleteNode') {
      const node = (await collections.nodes.doc(payload.nodeId).get()).data[0]
      if (!node) throw new Error('节点不存在')
      await assertEditableBank(node.bankId, user)
      const ids = await collectDescendantIds(node.bankId, payload.nodeId)
      await deleteNodesAndQuestions(node.bankId, ids)
      await refreshBankMeta(node.bankId)
      return ok(true)
    }

    if (action === 'createQuestion') {
      const input = payload.input || {}
      await assertEditableBank(input.bankId, user)
      const time = now()
      const question = {
        bankId: input.bankId,
        nodeId: input.nodeId,
        title: input.title,
        questionText: input.questionText || '',
        idea: input.idea || '',
        answerText: input.answerText || '',
        tags: input.tags || [],
        difficulty: input.difficulty || '基础',
        source: input.source || '',
        images: [],
        createdAt: time,
        updatedAt: time,
      }
      const result = await collections.questions.add(question)
      await refreshBankMeta(input.bankId)
      return ok({ ...question, _id: result.id })
    }

    if (action === 'updateQuestion') {
      const question = (await collections.questions.doc(payload.questionId).get()).data[0]
      if (!question) throw new Error('题目不存在')
      await assertEditableBank(question.bankId, user)
      await collections.questions.doc(payload.questionId).update({ ...(payload.input || {}), updatedAt: now() })
      await refreshBankMeta(question.bankId)
      return ok(true)
    }

    if (action === 'deleteQuestion') {
      const question = (await collections.questions.doc(payload.questionId).get()).data[0]
      if (!question) throw new Error('题目不存在')
      await assertEditableBank(question.bankId, user)
      await collections.questions.doc(payload.questionId).remove()
      await refreshBankMeta(question.bankId)
      return ok(true)
    }

    if (action === 'copyPublicBank') {
      const sourceBank = await getBank(payload.bankId)
      if (sourceBank.visibility !== 'public') throw new Error('只能复制公开题库')
      const sourceNodes = (await collections.nodes.where({ bankId: sourceBank._id }).get()).data || []
      const sourceQuestions = (await collections.questions.where({ bankId: sourceBank._id }).get()).data || []
      const time = now()
      const newBank = {
        ...sourceBank,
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
      delete newBank._id
      const bankResult = await collections.banks.add(newBank)
      const newBankId = bankResult.id
      const nodeIdMap = {}
      const copiedNodes = []
      for (const node of sourceNodes) {
        const copiedNode = {
          ...node,
          bankId: newBankId,
          parentId: null,
          createdAt: time,
          updatedAt: time,
        }
        delete copiedNode._id
        const result = await collections.nodes.add(copiedNode)
        nodeIdMap[node._id] = result.id
        copiedNodes.push({ oldId: node._id, oldParentId: node.parentId, newId: result.id })
      }
      for (const node of copiedNodes) {
        if (node.oldParentId && nodeIdMap[node.oldParentId]) {
          await collections.nodes.doc(node.newId).update({ parentId: nodeIdMap[node.oldParentId] })
        }
      }
      for (const question of sourceQuestions) {
        const copiedQuestion = {
          ...question,
          bankId: newBankId,
          nodeId: nodeIdMap[question.nodeId] || question.nodeId,
          createdAt: time,
          updatedAt: time,
        }
        delete copiedQuestion._id
        await collections.questions.add(copiedQuestion)
      }
      await collections.banks.doc(sourceBank._id).update({ copyCount: _.inc(1) })
      await refreshBankMeta(newBankId)
      return ok(await getBank(newBankId))
    }

    if (action === 'searchQuestions') {
      const keyword = String(payload.keyword || '').trim().toLowerCase()
      const banks = ((await collections.banks.where(_.or([{ visibility: 'public' }, { authorId: user._id }])).get()).data || [])
        .map(normalizeBank)
        .filter((bank) => bank.visibility === 'public' || bank.authorId === user._id)
      const bankMap = new Map(banks.map((bank) => [bank._id, bank]))
      const nodes = (await collections.nodes.get()).data || []
      const nodeMap = new Map(nodes.map((node) => [node._id, node]))
      const questions = (await collections.questions.where({ bankId: _.in(banks.map((bank) => bank._id)) }).get()).data || []
      return ok(
        questions
          .filter((question) => {
            if (!keyword) return true
            return [question.title, question.questionText, question.idea, question.answerText, question.source, (question.tags || []).join(' ')]
              .join(' ')
              .toLowerCase()
              .includes(keyword)
          })
          .map((question) => ({ question, bank: bankMap.get(question.bankId), node: nodeMap.get(question.nodeId) })),
      )
    }

    throw new Error(`未知操作：${action}`)
  } catch (error) {
    return fail(error)
  }
}
