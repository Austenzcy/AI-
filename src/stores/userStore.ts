import { defineStore } from 'pinia'
import type { User } from '@/types/models'
import { getCurrentAuthUser, loginWithEmailCode, logout, sendEmailCode } from '@/services/authService'
import { userService } from '@/services/userService'

export const useUserStore = defineStore('user', {
  state: () => ({
    currentUser: null as User | null,
    authUser: null as Record<string, unknown> | null,
    loading: false,
  }),
  getters: {
    isGuest: (state) => state.currentUser?.loginType !== 'email',
    displayName: (state) => state.currentUser?.nickname || String(state.authUser?.email || '') || '游客',
  },
  actions: {
    async loadCurrentUser() {
      this.loading = true
      try {
        this.authUser = await getCurrentAuthUser()
        this.currentUser = await userService.getCurrentUser()
      } finally {
        this.loading = false
      }
    },
    async saveProfile(profile: Partial<User>) {
      this.currentUser = await userService.upsertUserProfile(profile)
      return this.currentUser
    },
    async sendEmailCode(email: string) {
      return sendEmailCode(email)
    },
    async loginWithEmailCode(email: string, code: string) {
      const result = await loginWithEmailCode(email, code)
      if (result.uidChanged && result.oldUid) {
        await userService.migrateUserData(result.oldUid)
      }
      await this.loadCurrentUser()
      return result
    },
    async logout() {
      await logout()
      await this.loadCurrentUser()
    },
  },
})
