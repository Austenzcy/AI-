import { defineStore } from 'pinia'
import type { User } from '@/types/models'
import { userService } from '@/services/userService'

export const useUserStore = defineStore('user', {
  state: () => ({
    currentUser: null as User | null,
    loading: false,
  }),
  actions: {
    async loadCurrentUser() {
      this.loading = true
      try {
        this.currentUser = await userService.getCurrentUser()
      } finally {
        this.loading = false
      }
    },
    async saveProfile(profile: Partial<User>) {
      this.currentUser = await userService.upsertUserProfile(profile)
      return this.currentUser
    },
  },
})
