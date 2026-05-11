import { cloudbaseApp } from '@/config/cloudbase'
import type { BankInput, NodeInput, QuestionInput, User } from '@/types/models'

async function callBankApi<T>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const result = await cloudbaseApp.callFunction({
    name: 'bankApi',
    data: { action, payload },
  })
  const response = result.result as { success: boolean; data?: T; message?: string }
  if (!response?.success) throw new Error(response?.message || '云函数调用失败')
  return response.data as T
}

export const cloudbaseApi = {
  getCurrentUser: () => callBankApi('getCurrentUser'),
  upsertUserProfile: (profile: Partial<User>) => callBankApi('upsertUserProfile', { profile }),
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
}
