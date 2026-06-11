import { ensureCloudbaseAuth, getCloudbaseApp } from '@/config/cloudbase'
import type { QuestionImage } from '@/types/models'

const IMAGE_TYPES = ['image/png', 'image/jpg', 'image/jpeg', 'image/webp']
const MATERIAL_EXTENSIONS = ['pdf', 'doc', 'docx', 'png', 'jpg', 'jpeg', 'webp']
const IMAGE_MAX_SIZE = 5 * 1024 * 1024
const MATERIAL_MAX_SIZE = 50 * 1024 * 1024
const DOCX_MAX_SIZE = 20 * 1024 * 1024

function safeFileName(name: string) {
  const cleaned = name.replace(/[\\/:*?"<>|\s]+/g, '-')
  return cleaned || 'file'
}

function isCloudbaseMode() {
  return import.meta.env.VITE_DATA_MODE === 'cloudbase'
}

function buildLocalFileID(prefix: string, file: File) {
  return `local://${prefix}/${Date.now()}-${safeFileName(file.name)}`
}

async function uploadFile(cloudPath: string, file: File) {
  if (!isCloudbaseMode()) {
    return {
      fileID: buildLocalFileID(cloudPath, file),
      url: URL.createObjectURL(file),
    }
  }

  await ensureCloudbaseAuth()
  const app = getCloudbaseApp() as unknown as {
    uploadFile: (input: { cloudPath: string; filePath: File }) => Promise<{ fileID: string }>
  }
  const result = await app.uploadFile({ cloudPath, filePath: file })
  return { fileID: result.fileID }
}

export function validateQuestionImage(file: File, currentCount = 0) {
  if (currentCount >= 5) throw new Error('每道题最多上传 5 张图片')
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('仅支持 png / jpg / jpeg / webp 图片格式')
  if (file.size > IMAGE_MAX_SIZE) throw new Error('单张图片不能超过 5MB')
}

export function validateMaterialFile(file: File) {
  const extension = file.name.split('.').pop()?.toLowerCase() || ''
  if (!MATERIAL_EXTENSIONS.includes(extension)) {
    throw new Error('仅支持 pdf / doc / docx / png / jpg / jpeg / webp 文件格式')
  }
  if (file.size > MATERIAL_MAX_SIZE) throw new Error('文件过大，单个资料文件不能超过 50MB')
}

export async function uploadQuestionImage(file: File, userId: string, questionIdOrTempId: string): Promise<QuestionImage> {
  const cloudPath = `question-images/${userId}/${questionIdOrTempId}/${Date.now()}-${safeFileName(file.name)}`
  const result = await uploadFile(cloudPath, file)
  const urls = result.url ? {} : await getTempFileUrls([result.fileID])
  return {
    fileID: result.fileID,
    url: result.url || urls[result.fileID],
    name: file.name,
    size: file.size,
    type: file.type,
    createdAt: new Date().toISOString(),
  }
}

export async function uploadMaterialFile(file: File, userId: string) {
  const cloudPath = `public-materials/${userId}/${Date.now()}-${safeFileName(file.name)}`
  return uploadFile(cloudPath, file)
}
export function validateImportDocx(file: File) {
  const extension = file.name.split('.').pop()?.toLowerCase() || ''
  if (extension !== 'docx') throw new Error('仅支持 .docx 文件')
  if (file.size > DOCX_MAX_SIZE) throw new Error('DOCX 文件不能超过 20MB')
}

export async function uploadImportDocx(file: File, userId: string) {
  validateImportDocx(file)
  const cloudPath = `bank-imports/${userId}/${Date.now()}-${safeFileName(file.name)}`
  return uploadFile(cloudPath, file)
}

export async function getTempFileUrls(fileIDs: string[]): Promise<Record<string, string>> {
  const cloudFileIDs = fileIDs.filter((fileID) => fileID && !fileID.startsWith('local://'))
  if (!cloudFileIDs.length || !isCloudbaseMode()) return {}

  await ensureCloudbaseAuth()
  const app = getCloudbaseApp() as unknown as {
    getTempFileURL: (input: { fileList: string[] }) => Promise<{ fileList: Array<{ fileID: string; tempFileURL: string }> }>
  }
  const result = await app.getTempFileURL({ fileList: cloudFileIDs })
  return Object.fromEntries((result.fileList || []).map((item) => [item.fileID, item.tempFileURL]))
}

export async function resolveQuestionImageUrls<T extends { images?: QuestionImage[] }>(questions: T[]) {
  const fileIDs = questions.flatMap((question) => question.images || []).filter((image) => !image.url).map((image) => image.fileID)
  if (!fileIDs.length) return questions
  const urls = await getTempFileUrls(fileIDs)
  questions.forEach((question) => {
    if (!question.images) return
    question.images = question.images.map((image) => ({
      ...image,
      url: image.url || urls[image.fileID] || image.fileID,
    }))
  })
  return questions
}

export async function deleteQuestionImage(fileID: string) {
  if (!fileID || fileID.startsWith('local://') || !isCloudbaseMode()) return true
  await ensureCloudbaseAuth()
  const app = getCloudbaseApp() as unknown as {
    deleteFile?: (input: { fileList: string[] }) => Promise<unknown>
  }
  if (!app.deleteFile) return true
  await app.deleteFile({ fileList: [fileID] })
  return true
}



