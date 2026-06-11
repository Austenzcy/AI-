import { createRouter, createWebHashHistory } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'
import HomeView from '@/views/HomeView.vue'
import MyBanksView from '@/views/MyBanksView.vue'
import PublicBanksView from '@/views/PublicBanksView.vue'
import BankView from '@/views/BankView.vue'
import BankEditView from '@/views/BankEditView.vue'
import SearchView from '@/views/SearchView.vue'
import AiAssistantView from '@/views/AiAssistantView.vue'
import ProfileView from '@/views/ProfileView.vue'
import LoginView from '@/views/LoginView.vue'
import RegisterView from '@/views/RegisterView.vue'
import MaterialsView from '@/views/MaterialsView.vue'
import ImportBankView from '@/views/ImportBankView.vue'

const router = createRouter({
  history: createWebHashHistory(),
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
        { path: 'materials', name: 'materials', component: MaterialsView },
        { path: 'import-bank', name: 'import-bank', component: ImportBankView },
        { path: 'ai-assistant', name: 'ai-assistant', component: AiAssistantView },
        { path: 'profile', name: 'profile', component: ProfileView },
        { path: 'login', name: 'login', component: LoginView },
        { path: 'register', name: 'register', component: RegisterView },
      ],
    },
  ],
})

export default router

