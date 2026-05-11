import { api } from './api'

export const bankService = {
  listMyBanks: api.listMyBanks,
  listPublicBanks: api.listPublicBanks,
  listFavoriteBankIds: api.listFavoriteBankIds,
  favoriteBank: api.favoriteBank,
  unfavoriteBank: api.unfavoriteBank,
  getBankDetail: api.getBankDetail,
  createBank: api.createBank,
  updateBank: api.updateBank,
  deleteBank: api.deleteBank,
  copyPublicBank: api.copyPublicBank,
}
