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
  materials: db.collection('materials'),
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

function normalizeImages(images) {
  return (images || []).map((image) => {
    if (typeof image === 'string') {
      return {
        fileID: image,
        url: image,
        name: '题目图片',
        size: 0,
        type: '',
        createdAt: now(),
      }
    }
    return {
      fileID: image.fileID,
      url: image.url || '',
      name: image.name || '题目图片',
      size: image.size || 0,
      type: image.type || '',
      createdAt: image.createdAt || now(),
    }
  })
}

function normalizeQuestion(question) {
  return {
    ...question,
    images: normalizeImages(question.images),
    isFeatured: question.isFeatured ?? false,
    featuredReason: question.featuredReason || '',
    featuredAt: question.featuredAt ?? null,
    contentFormat: question.contentFormat || 'plain',
  }
}

function normalizeMaterial(material) {
  return {
    ...material,
    description: material.description || '',
    school: material.school || '',
    year: material.year || '',
    fileUrl: material.fileUrl || '',
    downloadCount: material.downloadCount || 0,
  }
}

function normalizeLoginType(identity) {
  const raw = String(identity.loginType || '').toLowerCase()
  if (raw.includes('email') || identity.email) return 'email'
  if (raw.includes('anonymous') || raw.includes('anon')) return 'anonymous'
  return 'unknown'
}

function cleanUpdateData(data) {
  const cloned = { ...(data || {}) }
  delete cloned._id
  return cloned
}

async function safeUpdate(action, collectionName, docId, data) {
  const updateData = cleanUpdateData(data)
  try {
    return await collections[collectionName].doc(docId).update(updateData)
  } catch (err) {
    console.error('[bankApi] update failed', {
      action,
      collection: collectionName,
      docId,
      updateKeys: Object.keys(updateData || {}),
      err,
    })
    throw err
  }
}

async function safeSet(action, collectionName, docId, data) {
  const setData = cleanUpdateData(data)
  try {
    return await collections[collectionName].doc(docId).set(setData)
  } catch (err) {
    console.error('[bankApi] set failed', {
      action,
      collection: collectionName,
      docId,
      setKeys: Object.keys(setData || {}),
      err,
    })
    throw err
  }
}

function getCurrentUserIdentity(event, context) {
  const auth = app.auth()
  const userInfo = auth.getUserInfo() || {}
  const payload = event && event.payload ? event.payload : {}
  const clientUser = payload.clientUser || event.clientUser || {}

  console.log('[bankApi] auth debug', {
    action: event && event.action,
    uid: userInfo.uid || '',
    openId: userInfo.openId || '',
    customUserId: userInfo.customUserId || '',
    loginType: userInfo.loginType || '',
    contextKeys: context ? Object.keys(context) : [],
    eventKeys: event ? Object.keys(event) : [],
    hasClientUid: Boolean(clientUser.uid),
  })

  const serverUid =
    userInfo.uid ||
    userInfo.customUserId ||
    userInfo.openId ||
    context?.OPENID ||
    context?.openId ||
    context?.WX_OPENID ||
    context?.UNIONID ||
    event?.uid ||
    event?.userId ||
    event?.authorId

  if (serverUid) {
    return {
      uid: serverUid,
      email: userInfo.email || clientUser.email || '',
      openId: userInfo.openId || '',
      customUserId: userInfo.customUserId || '',
      loginType: userInfo.loginType || clientUser.loginType || '',
      source: 'server',
    }
  }

  if (clientUser.uid) {
    console.warn('[bankApi] 使用前端 clientUid 兜底，仅用于 MVP 调试', {
      action: event && event.action,
      clientUid: clientUser.uid,
    })
    return {
      uid: clientUser.uid,
      email: clientUser.email || '',
      openId: clientUser.openId || '',
      customUserId: clientUser.customUserId || '',
      loginType: clientUser.loginType || 'client-fallback',
      source: 'client-fallback',
    }
  }

  console.error('[bankApi] no user identity', {
    action: event && event.action,
    contextKeys: context ? Object.keys(context) : [],
    eventKeys: event ? Object.keys(event) : [],
    userInfo,
  })
  throw new Error('云函数未获取到用户身份，请查看 bankApi 日志中的 auth.getUserInfo 输出。')
}

async function currentUser(event, context, action = 'unknown') {
  const identity = getCurrentUserIdentity(event, context)
  const id = identity.uid
  const result = await collections.users.doc(id).get().catch(() => ({ data: [] }))
  if (result.data && result.data[0]) {
    const user = result.data[0]
    return {
      ...user,
      uid: user.uid || user._id,
      email: user.email || identity.email || '',
      loginType: user.loginType || normalizeLoginType(identity),
      classId: user.classId ?? null,
      className: user.className ?? '',
    }
  }
  const time = now()
  const user = {
    _id: id,
    uid: id,
    nickname: `同学${id.slice(-4)}`,
    email: identity.email || '',
    loginType: normalizeLoginType(identity),
    school: '',
    major: '',
    classId: null,
    className: '',
    avatarUrl: '',
    createdAt: time,
    updatedAt: time,
  }
  await safeSet(action, 'users', id, user)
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
  await safeUpdate('refreshBankMeta', 'banks', bankId, {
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
    const user = await currentUser(event, context, action)

    if (action === 'getCurrentUser') return ok(user)

    if (action === 'upsertUserProfile') {
      const profile = payload.profile || {}
      const data = {
        nickname: profile.nickname || user.nickname,
        email: user.email || '',
        loginType: user.loginType || 'unknown',
        school: profile.school || '',
        major: profile.major || '',
        classId: profile.classId ?? user.classId ?? null,
        className: profile.className || '',
        avatarUrl: profile.avatarUrl || '',
        updatedAt: now(),
      }
      await safeUpdate(action, 'users', user._id, data)
      return ok({ ...user, ...data })
    }

    if (action === 'migrateUserData') {
      const oldUid = String(payload.oldUid || '').trim()
      if (!oldUid) return ok({ migrated: false, message: '缺少 oldUid，未执行迁移' })
      if (oldUid === user._id) return ok({ migrated: false, message: 'uid 未变化，无需迁移' })

      console.warn('[bankApi] migrateUserData start', {
        oldUid,
        newUid: user._id,
      })

      const bankResult = await collections.banks.where({ authorId: oldUid }).update({
        authorId: user._id,
        authorName: user.nickname,
        updatedAt: now(),
      })
      const favoriteResult = await collections.favorites.where({ userId: oldUid }).update({
        userId: user._id,
      })
      await safeUpdate(action, 'users', user._id, {
        migratedFromUid: oldUid,
        updatedAt: now(),
      })

      return ok({
        migrated: true,
        oldUid,
        newUid: user._id,
        banks: bankResult,
        favorites: favoriteResult,
      })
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
        await safeUpdate(action, 'banks', bank._id, { favoriteCount: _.inc(1) })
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
        await safeUpdate(action, 'banks', payload.bankId, { favoriteCount: Math.max(0, bank.favoriteCount - 1) })
      }
      return ok(await getBank(payload.bankId))
    }

    if (action === 'getBankDetail') {
      const bank = await getBank(payload.bankId)
      if (!canView(bank, user)) throw new Error('无权访问该题库')
      await safeUpdate(action, 'banks', bank._id, { viewCount: _.inc(1) })
      const nodes = (await collections.nodes.where({ bankId: bank._id }).orderBy('order', 'asc').get()).data || []
      const questions = (await collections.questions.where({ bankId: bank._id }).get()).data || []
      return ok({ bank: await getBank(bank._id), nodes, questions: questions.map(normalizeQuestion) })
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
      await safeUpdate(action, 'banks', payload.bankId, {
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
      await safeUpdate(action, 'nodes', payload.nodeId, { ...(payload.input || {}), updatedAt: now() })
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
        images: normalizeImages(input.images),
        isFeatured: input.isFeatured ?? false,
        featuredReason: input.featuredReason || '',
        featuredAt: input.isFeatured ? input.featuredAt || time : null,
        contentFormat: input.contentFormat || 'plain',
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
      const input = payload.input || {}
      const updateData = { ...input, updatedAt: now() }
      if (input.images !== undefined) updateData.images = normalizeImages(input.images)
      const willBeFeatured = input.isFeatured ?? question.isFeatured ?? false
      updateData.isFeatured = willBeFeatured
      updateData.featuredReason = input.featuredReason ?? question.featuredReason ?? ''
      updateData.featuredAt = willBeFeatured ? input.featuredAt || question.featuredAt || now() : null
      updateData.contentFormat = input.contentFormat || question.contentFormat || 'plain'
      await safeUpdate(action, 'questions', payload.questionId, updateData)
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
          await safeUpdate(action, 'nodes', node.newId, { parentId: nodeIdMap[node.oldParentId] })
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
      await safeUpdate(action, 'banks', sourceBank._id, { copyCount: _.inc(1) })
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
          .map((question) => {
            const normalizedQuestion = normalizeQuestion(question)
            return { question: normalizedQuestion, bank: bankMap.get(normalizedQuestion.bankId), node: nodeMap.get(normalizedQuestion.nodeId) }
          }),
      )
    }

    if (action === 'listFeaturedQuestions') {
      const publicBanks = ((await collections.banks.where({ visibility: 'public' }).get()).data || []).map(normalizeBank)
      if (!publicBanks.length) return ok([])
      const bankMap = new Map(publicBanks.map((bank) => [bank._id, bank]))
      const questions =
        (await collections.questions.where({ bankId: _.in(publicBanks.map((bank) => bank._id)), isFeatured: true }).get()).data || []
      const nodes = (await collections.nodes.where({ bankId: _.in(publicBanks.map((bank) => bank._id)) }).get()).data || []
      const nodeMap = new Map(nodes.map((node) => [node._id, node]))
      return ok(
        questions
          .map(normalizeQuestion)
          .map((question) => ({
            question,
            bank: bankMap.get(question.bankId),
            node: nodeMap.get(question.nodeId),
          }))
          .filter((item) => item.bank)
          .sort((a, b) =>
            String(b.question.featuredAt || b.question.updatedAt).localeCompare(String(a.question.featuredAt || a.question.updatedAt)),
          )
          .slice(0, 1),
      )
    }

    if (action === 'listMaterials') {
      const keyword = String(payload.keyword || '').trim().toLowerCase()
      const category = String(payload.category || '')
      const course = String(payload.course || '').trim().toLowerCase()
      const sortBy = String(payload.sortBy || 'latest')
      const materials = ((await collections.materials.get()).data || []).map(normalizeMaterial)
      return ok(
        materials
          .filter((material) => {
            const matchesKeyword =
              !keyword ||
              [
                material.title,
                material.description,
                material.course,
                material.school,
                material.year,
                material.fileName,
                material.uploaderName,
              ]
                .join(' ')
                .toLowerCase()
                .includes(keyword)
            return (
              matchesKeyword &&
              (!category || material.category === category) &&
              (!course || String(material.course || '').toLowerCase().includes(course))
            )
          })
          .sort((a, b) =>
            sortBy === 'downloads'
              ? (b.downloadCount || 0) - (a.downloadCount || 0) ||
                String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
              : String(b.createdAt || '').localeCompare(String(a.createdAt || '')),
          ),
      )
    }

    if (action === 'createMaterial') {
      const input = payload.input || {}
      const time = now()
      const material = {
        title: String(input.title || '').trim(),
        description: input.description || '',
        category: input.category || '其他',
        course: input.course || '线性代数',
        school: input.school || '',
        year: input.year || '',
        fileID: input.fileID,
        fileUrl: input.fileUrl || '',
        fileName: input.fileName,
        fileType: input.fileType || '',
        fileSize: input.fileSize || 0,
        uploaderId: user._id,
        uploaderName: user.nickname,
        downloadCount: 0,
        createdAt: time,
        updatedAt: time,
      }
      if (!material.title) throw new Error('资料标题不能为空')
      if (!material.fileID) throw new Error('资料文件不能为空')
      const result = await collections.materials.add(material)
      return ok({ ...material, _id: result.id })
    }

    if (action === 'incrementMaterialDownloadCount') {
      const material = (await collections.materials.doc(payload.materialId).get()).data[0]
      if (!material) throw new Error('资料不存在')
      await safeUpdate(action, 'materials', payload.materialId, {
        downloadCount: _.inc(1),
        updatedAt: now(),
      })
      const updated = (await collections.materials.doc(payload.materialId).get()).data[0]
      return ok(normalizeMaterial(updated))
    }

    if (action === 'deleteMaterial') {
      const material = (await collections.materials.doc(payload.materialId).get()).data[0]
      if (!material) throw new Error('资料不存在')
      if (material.uploaderId !== user._id) throw new Error('只有上传者可以删除资料')
      await collections.materials.doc(payload.materialId).remove()
      return ok(true)
    }

    throw new Error(`未知操作：${action}`)
  } catch (error) {
    return fail(error)
  }
}
