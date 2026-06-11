import { ensureCloudbaseAuth, getCloudbaseApp, getCloudbaseClientUser, logCloudbaseDebug } from '@/config/cloudbase'
import type { BankInput, MaterialInput, NodeInput, ParsedBankImport, QuestionInput, User } from '@/types/models'

function normalizeCloudbaseError(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return '云函数调用失败，请查看控制台日志'
}

async function callBankApi<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  try {
    logCloudbaseDebug(action)
    await ensureCloudbaseAuth()
    const clientUser = getCloudbaseClientUser()
    const result = await getCloudbaseApp().callFunction({
      name: 'bankApi',
      data: {
        action,
        payload: {
          ...payload,
          clientUser,
        },
      },
    })
    const response = result.result as { success: boolean; data?: T; message?: string }
    if (!response?.success) throw new Error(response?.message || '云函数调用失败，请查看控制台日志')
    return response.data as T
  } catch (error) {
    console.error('[CloudBase] callFunction failed', { action, payload, error })
    throw new Error(normalizeCloudbaseError(error))
  }
}

export const cloudbaseApi = {
  getCurrentUser: () => callBankApi('getCurrentUser'),
  upsertUserProfile: (profile: Partial<User>) => callBankApi('upsertUserProfile', { profile }),
  migrateUserData: (oldUid: string) => callBankApi('migrateUserData', { oldUid }),
  listMyBanks: () => callBankApi('listMyBanks'),
  listPublicBanks: (keyword = '') => callBankApi('listPublicBanks', { keyword }),
  listFavoriteBankIds: () => callBankApi('listFavoriteBankIds'),
  favoriteBank: (bankId: string) => callBankApi('favoriteBank', { bankId }),
  unfavoriteBank: (bankId: string) => callBankApi('unfavoriteBank', { bankId }),
  getBankDetail: (bankId: string) => callBankApi('getBankDetail', { bankId }),
  createBank: (input: BankInput) => callBankApi('createBank', { input }),
  updateBank: (bankId: string, input: Partial<BankInput>) => callBankApi('updateBank', { bankId, input }),
  deleteBank: (bankId: string) => callBankApi('deleteBank', { bankId }),
  createNode: (input: NodeInput) => callBankApi('createNode', { input }),
  updateNode: (nodeId: string, input: Partial<NodeInput>) => callBankApi('updateNode', { nodeId, input }),
  deleteNode: (nodeId: string) => callBankApi('deleteNode', { nodeId }),
  createQuestion: (input: QuestionInput) => callBankApi('createQuestion', { input }),
  updateQuestion: (questionId: string, input: Partial<QuestionInput>) =>
    callBankApi('updateQuestion', { questionId, input }),
  deleteQuestion: (questionId: string) => callBankApi('deleteQuestion', { questionId }),
  copyPublicBank: (bankId: string) => callBankApi('copyPublicBank', { bankId }),
  searchQuestions: (keyword: string) => callBankApi('searchQuestions', { keyword }),
  listFeaturedQuestions: () => callBankApi('listFeaturedQuestions'),
  listMaterials: (keyword = '', category = '', course = '', sortBy = 'latest') =>
    callBankApi('listMaterials', { keyword, category, course, sortBy }),
  createMaterial: (input: MaterialInput) => callBankApi('createMaterial', { input }),
  incrementMaterialDownloadCount: (materialId: string) => callBankApi('incrementMaterialDownloadCount', { materialId }),
  deleteMaterial: (materialId: string) => callBankApi('deleteMaterial', { materialId }),
  parseDocxBankPreview: (fileID: string, fileName: string) =>
    callBankApi('parseDocxBankPreview', { fileID, fileName }),
  confirmDocxBankImport: (data: ParsedBankImport) => callBankApi('confirmDocxBankImport', { data }),
}

