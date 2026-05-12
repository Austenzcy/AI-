import { api } from './api'

export const userService = {
  getCurrentUser: api.getCurrentUser,
  upsertUserProfile: api.upsertUserProfile,
  migrateUserData: api.migrateUserData,
}
