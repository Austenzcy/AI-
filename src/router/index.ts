import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'
import HomeView from '@/views/HomeView.vue'
import MyBanksView from '@/views/MyBanksView.vue'
import PublicBanksView from '@/views/PublicBanksView.vue'
import BankView from '@/views/BankView.vue'
import BankEditView from '@/views/BankEditView.vue'
import SearchView from '@/views/SearchView.vue'
import AiAssistantView from '@/views/AiAssistantView.vue'
import ProfileView from '@/views/ProfileView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: MainLayout,
      children: [
        { path: '', name: 'home', component: HomeView },
        { path: 'my-banks', name: 'my-banks', component: MyBanksView },
        { path: 'public-banks', name: 'public-banks', component: PublicBanksView },
        { path: 'bank/:bankId', name: 'bank-view', component: BankView, props: true },
        { path: 'bank/:bankId/edit', name: 'bank-edit', component: BankEditView, props: true },
        { path: 'search', name: 'search', component: SearchView },
        { path: 'ai-assistant', name: 'ai-assistant', component: AiAssistantView },
        { path: 'profile', name: 'profile', component: ProfileView },
      ],
    },
  ],
})

export default router
