import cloudbase from '@cloudbase/js-sdk'

let app: ReturnType<typeof cloudbase.init> | null = null
let authReadyPromise: Promise<void> | null = null
let cachedClientUser: Record<string, unknown> | null = null

export function getCloudbaseEnvId() {
  return import.meta.env.VITE_CLOUDBASE_ENV_ID
}

export function getCloudbaseApp() {
  const envId = getCloudbaseEnvId()
  if (!envId) {
    throw new Error('缺少 VITE_CLOUDBASE_ENV_ID，请检查 .env.production')
  }
  if (!app) {
    app = cloudbase.init({ env: envId })
  }
  return app
}

function extractClientUser(user: unknown) {
  if (!user || typeof user !== 'object') return null
  const value = user as Record<string, unknown>
  return {
    uid: value.uid || value.userId || value._id || value.uuid || '',
    email: value.email || '',
    isAnonymous: value.is_anonymous ?? value.isAnonymous ?? false,
    openId: value.openId || value.openid || '',
    customUserId: value.customUserId || '',
    loginType: value.loginType || value.provider || '',
  }
}

export function getCloudbaseClientUser() {
  return cachedClientUser
}

export async function ensureCloudbaseAuth() {
  if (authReadyPromise) return authReadyPromise

  authReadyPromise = (async () => {
    const cloudbaseApp = getCloudbaseApp()
    const auth = cloudbaseApp.auth({ persistence: 'local' })
    let currentUser = await auth.getCurrentUser()
    if (!currentUser) {
      const result = await auth.signInAnonymously()
      if (result?.error) throw result.error
      currentUser = await auth.getCurrentUser()
    }
    cachedClientUser = extractClientUser(currentUser)
    console.info('[CloudBase] auth ready', {
      hasCurrentUser: Boolean(currentUser),
      clientUser: cachedClientUser,
    })
  })().catch((error) => {
    authReadyPromise = null
    cachedClientUser = null
    console.error('[CloudBase] anonymous auth failed', error)
    throw new Error('CloudBase 匿名登录失败，请确认控制台已开启匿名登录方式。')
  })

  return authReadyPromise
}

export async function refreshCloudbaseClientUser() {
  const auth = getCloudbaseApp().auth({ persistence: 'local' })
  const currentUser = await auth.getCurrentUser()
  cachedClientUser = extractClientUser(currentUser)
  return cachedClientUser
}

export function resetCloudbaseAuthCache() {
  authReadyPromise = null
  cachedClientUser = null
}

export function logCloudbaseDebug(action?: string) {
  console.info('[CloudBase] debug', {
    dataMode: import.meta.env.VITE_DATA_MODE,
    hasEnvId: Boolean(getCloudbaseEnvId()),
    envId: getCloudbaseEnvId(),
    action,
  })
}
