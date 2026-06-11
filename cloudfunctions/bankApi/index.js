const cloudbase = require('@cloudbase/node-sdk')
const https = require('https')
const mammoth = require('mammoth')
const cheerio = require('cheerio')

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


function createTempId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

function splitTags(value) {
  return String(value || '')
    .split(/[，,、\s]+/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function normalizeDifficultyValue(value, warnings) {
  const text = String(value || '').trim()
  if (['基础', '中等', '困难'].includes(text)) return text
  if (text) warnings.push(`难度“${text}”不合法，已默认中等。`)
  return '中等'
}

function appendQuestionField(question, field, text) {
  if (!question || !field || !text) return
  question[field] = question[field] ? `${question[field]}\n${text}` : text
}

async function getTempFileURL(fileID) {
  const result = await app.getTempFileURL({ fileList: [fileID] })
  const file = result.fileList && result.fileList[0]
  if (!file || !file.tempFileURL) throw new Error('无法获取 DOCX 临时下载链接')
  return file.tempFileURL
}

function downloadBuffer(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (response) => {
        if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
          downloadBuffer(response.headers.location).then(resolve).catch(reject)
          return
        }
        if (response.statusCode !== 200) {
          reject(new Error(`DOCX 下载失败，状态码 ${response.statusCode}`))
          response.resume()
          return
        }
        const chunks = []
        response.on('data', (chunk) => chunks.push(chunk))
        response.on('end', () => resolve(Buffer.concat(chunks)))
      })
      .on('error', reject)
  })
}

function parseDocxHtmlToImport(html, fileName) {
  const $ = cheerio.load(html)
  const warnings = []
  const bank = {
    title: '',
    description: '',
    course: '线性代数',
    school: '',
    visibility: 'private',
  }
  const nodes = []
  const questions = []
  let currentCategory = null
  let currentType = null
  let currentTip = null
  let currentQuestion = null
  let currentField = ''
  const orderCounter = { root: 0 }

  function nextOrder(parentTempId) {
    const key = parentTempId || 'root'
    orderCounter[key] = (orderCounter[key] || 0) + 1
    return orderCounter[key]
  }

  function currentNodeId() {
    return currentTip?.tempId || currentType?.tempId || currentCategory?.tempId || ''
  }

  function pushNode(nodeName, nodeType, parentTempId) {
    const name = String(nodeName || '').trim()
    if (!name) return null
    const node = {
      tempId: createTempId('node'),
      parentTempId: parentTempId || null,
      nodeName: name,
      nodeType,
      order: nextOrder(parentTempId || null),
    }
    nodes.push(node)
    return node
  }

  function startQuestion(title) {
    const nodeTempId = currentNodeId()
    const questionTitle = String(title || '').trim() || `未命名题目 ${questions.length + 1}`
    if (!nodeTempId) warnings.push(`题目“${questionTitle}”未找到所属节点，请检查 DOCX 标题层级。`)
    currentQuestion = {
      tempId: createTempId('question'),
      nodeTempId,
      title: questionTitle,
      questionText: '',
      idea: '',
      answerText: '',
      tags: [],
      difficulty: '中等',
      source: 'DOCX导入',
    }
    questions.push(currentQuestion)
    currentField = 'questionText'
  }

  function handleParagraph(rawText) {
    const text = String(rawText || '').replace(/\u00a0/g, ' ').trim()
    if (!text) return
    const fieldMatch = text.match(/^(题目正文|解题思路|详细解析|标签|难度|来源)[:：]\s*(.*)$/)
    const titleMatch = text.match(/^题目[:：]\s*(.*)$/)
    if (titleMatch) {
      startQuestion(titleMatch[1])
      return
    }
    if (fieldMatch) {
      const label = fieldMatch[1]
      const rest = fieldMatch[2] || ''
      if (!currentQuestion) {
        warnings.push(`发现“${label}”字段，但前面没有“题目：”。`)
        return
      }
      if (label === '题目正文') currentField = 'questionText'
      if (label === '解题思路') currentField = 'idea'
      if (label === '详细解析') currentField = 'answerText'
      if (label === '标签') {
        currentQuestion.tags = splitTags(rest)
        currentField = ''
        return
      }
      if (label === '难度') {
        currentQuestion.difficulty = normalizeDifficultyValue(rest, warnings)
        currentField = ''
        return
      }
      if (label === '来源') {
        currentQuestion.source = rest || 'DOCX导入'
        currentField = ''
        return
      }
      appendQuestionField(currentQuestion, currentField, rest)
      return
    }
    appendQuestionField(currentQuestion, currentField, text)
  }

  $('h1,h2,h3,h4,p').each((_index, element) => {
    const tag = element.tagName.toLowerCase()
    const text = $(element).text().trim()
    if (!text) return
    if (tag === 'h1') {
      if (!bank.title) bank.title = text
      return
    }
    if (tag === 'h2') {
      currentCategory = pushNode(text, '大类', null)
      currentType = null
      currentTip = null
      return
    }
    if (tag === 'h3') {
      if (!currentCategory) warnings.push(`题型“${text}”前缺少标题 2 大类。`)
      currentType = pushNode(text, '题型', currentCategory?.tempId || null)
      currentTip = null
      return
    }
    if (tag === 'h4') {
      if (!currentType && !currentCategory) warnings.push(`小技巧“${text}”前缺少标题 2 或标题 3。`)
      currentTip = pushNode(text, '小技巧', currentType?.tempId || currentCategory?.tempId || null)
      return
    }
    handleParagraph(text)
  })

  if (!bank.title) {
    bank.title = String(fileName || '').replace(/\.docx$/i, '') || 'DOCX 导入题库'
    warnings.push('未识别到题库标题，已使用文件名作为题库标题。')
  }
  if (!nodes.length) warnings.push('未识别到任何节点，请检查是否使用了 Word 标题 2 / 标题 3 / 标题 4。')
  if (!questions.length) warnings.push('未识别到任何题目，请检查是否使用了“题目：”字段。')
  questions.forEach((question) => {
    if (!question.questionText) warnings.push(`题目“${question.title}”缺少题目正文。`)
    if (!question.nodeTempId) warnings.push(`题目“${question.title}”没有所属节点，确认导入前请在预览页选择节点。`)
  })

  return { bank, nodes, questions, warnings }
}

function validateImportPayload(data) {
  if (!data || !data.bank || !Array.isArray(data.nodes) || !Array.isArray(data.questions)) {
    throw new Error('导入数据格式不正确')
  }
  if (!String(data.bank.title || '').trim()) throw new Error('未识别到题库标题')
  if (!data.nodes.length) throw new Error('未识别到任何节点')
  if (!data.questions.length) throw new Error('未识别到任何题目')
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


    if (action === 'parseDocxBankPreview') {
      const fileID = String(payload.fileID || '').trim()
      const fileName = String(payload.fileName || '导入题库.docx')
      if (!fileID) throw new Error('缺少 DOCX 文件 fileID')
      try {
        console.log('[bankApi] parseDocxBankPreview start', { action, fileID, fileName })
        const url = await getTempFileURL(fileID)
        const buffer = await downloadBuffer(url)
        const result = await mammoth.convertToHtml({ buffer })
        const parsed = parseDocxHtmlToImport(result.value || '', fileName)
        if (result.messages && result.messages.length) {
          parsed.warnings = [
            ...(parsed.warnings || []),
            ...result.messages.map((message) => `Word 解析提示：${message.message || message.type}`),
          ]
        }
        console.log('[bankApi] parseDocxBankPreview done', {
          action,
          nodeCount: parsed.nodes.length,
          questionCount: parsed.questions.length,
          warningCount: parsed.warnings.length,
        })
        return ok(parsed)
      } catch (err) {
        console.error('[bankApi] parse DOCX failed', { action, fileID, stage: 'parseDocxBankPreview', err })
        throw new Error('DOCX 解析失败，请检查文档格式是否符合要求')
      }
    }

    if (action === 'confirmDocxBankImport') {
      const data = payload.data || payload
      validateImportPayload(data)
      const time = now()
      const bank = {
        title: String(data.bank.title || '').trim(),
        description: data.bank.description || '',
        course: data.bank.course || '线性代数',
        school: data.bank.school || '',
        authorId: user._id,
        authorName: user.nickname || (user.email ? String(user.email).split('@')[0] : '导入者'),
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
      const bankResult = await collections.banks.add(bank)
      const bankId = bankResult.id
      const nodeMap = {}
      for (const node of data.nodes) {
        const parentId = node.parentTempId ? nodeMap[node.parentTempId] || null : null
        const nodeData = {
          bankId,
          parentId,
          nodeName: String(node.nodeName || '').trim() || '未命名节点',
          nodeType: ['大类', '题型', '小技巧', '其他'].includes(node.nodeType) ? node.nodeType : '其他',
          description: '',
          order: Number(node.order || 1),
          createdAt: time,
          updatedAt: time,
        }
        const result = await collections.nodes.add(nodeData)
        nodeMap[node.tempId] = result.id
      }
      for (const question of data.questions) {
        const nodeId = nodeMap[question.nodeTempId]
        if (!nodeId) throw new Error(`题目“${question.title || '未命名题目'}”缺少所属节点`)
        const questionData = {
          bankId,
          nodeId,
          title: String(question.title || '').trim() || '未命名题目',
          questionText: question.questionText || '',
          idea: question.idea || '',
          answerText: question.answerText || '',
          tags: Array.isArray(question.tags) ? question.tags.filter(Boolean) : [],
          difficulty: ['基础', '中等', '困难'].includes(question.difficulty) ? question.difficulty : '中等',
          source: question.source || 'DOCX导入',
          images: [],
          isFeatured: false,
          featuredReason: '',
          featuredAt: null,
          contentFormat: 'plain',
          createdAt: time,
          updatedAt: time,
        }
        await collections.questions.add(questionData)
      }
      await refreshBankMeta(bankId)
      console.log('[bankApi] confirmDocxBankImport done', {
        action,
        bankId,
        nodeCount: data.nodes.length,
        questionCount: data.questions.length,
      })
      return ok({ bankId })
    }    throw new Error(`未知操作：${action}`)
  } catch (error) {
    return fail(error)
  }
}




