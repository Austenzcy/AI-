<template>
  <div class="page auth-page">
    <section class="content-card auth-card">
      <h1>邮箱登录 / 注册</h1>
      <p>输入邮箱验证码即可登录；如果是新邮箱，会自动创建账号。</p>
      <el-form label-position="top" :model="form">
        <el-form-item label="邮箱">
          <div class="email-row">
            <el-input v-model="form.email" autocomplete="email" placeholder="you@example.com" />
            <el-button :loading="sending" :disabled="sendDisabled" @click="sendCode">
              {{ countdown > 0 ? `${countdown}s` : '获取验证码' }}
            </el-button>
          </div>
        </el-form-item>
        <el-form-item label="验证码">
          <el-input v-model="form.code" autocomplete="one-time-code" placeholder="请输入邮箱验证码" />
        </el-form-item>
        <el-button type="primary" :loading="loading" :disabled="!canSubmit" @click="submit">登录 / 注册</el-button>
      </el-form>
      <div class="auth-links">
        <RouterLink to="/register">注册页也是验证码登录</RouterLink>
        <RouterLink to="/my-banks">游客继续使用</RouterLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/userStore'

const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)
const sending = ref(false)
const countdown = ref(0)
let timer: number | undefined
const form = reactive({ email: '', code: '' })

const emailValid = computed(() => /^\S+@\S+\.\S+$/.test(form.email.trim()))
const sendDisabled = computed(() => sending.value || countdown.value > 0 || !emailValid.value)
const canSubmit = computed(() => emailValid.value && Boolean(form.code.trim()) && !loading.value)

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})

function startCountdown() {
  countdown.value = 60
  if (timer) window.clearInterval(timer)
  timer = window.setInterval(() => {
    countdown.value -= 1
    if (countdown.value <= 0 && timer) {
      window.clearInterval(timer)
      timer = undefined
    }
  }, 1000)
}

async function sendCode() {
  if (!emailValid.value) {
    ElMessage.error('邮箱格式不正确')
    return
  }
  sending.value = true
  try {
    await userStore.sendEmailCode(form.email)
    ElMessage.success('验证码已发送，请查收邮箱')
    startCountdown()
  } catch (error) {
    console.error('[LoginView] send email code failed', error)
    ElMessage.error(error instanceof Error ? `获取验证码失败：${error.message}` : '获取验证码失败')
  } finally {
    sending.value = false
  }
}

async function submit() {
  if (!emailValid.value) {
    ElMessage.error('邮箱格式不正确')
    return
  }
  if (!form.code.trim()) {
    ElMessage.error('验证码不能为空')
    return
  }
  loading.value = true
  try {
    await userStore.loginWithEmailCode(form.email, form.code)
    ElMessage.success('登录成功')
    router.push('/my-banks')
  } catch (error) {
    console.error('[LoginView] email code login failed', error)
    ElMessage.error(error instanceof Error ? `登录失败：${error.message}` : '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.auth-page {
  display: grid;
  place-items: start center;
}

.auth-card {
  width: min(460px, 100%);
  padding: 24px;
}

h1,
p {
  margin: 0;
}

h1 {
  color: #102a43;
}

p {
  margin: 8px 0 18px;
  color: #61758a;
}

.email-row {
  display: grid;
  grid-template-columns: 1fr 120px;
  gap: 10px;
  width: 100%;
}

.auth-links {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  color: #1f8ef1;
}
</style>
