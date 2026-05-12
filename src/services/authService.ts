import {
  ensureCloudbaseAuth,
  getCloudbaseApp,
  getCloudbaseClientUser,
  refreshCloudbaseClientUser,
  resetCloudbaseAuthCache,
} from '@/config/cloudbase'

export interface EmailAuthResult {
  oldUid?: string
  newUid?: string
  uidChanged: boolean
  user: Record<string, unknown> | null
}

type VerificationInfo = { verification_id: string; is_user: boolean }

const emailVerificationMap = new Map<string, VerificationInfo>()

function authInstance() {
  return getCloudbaseApp().auth({ persistence: 'local' })
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

function assertEmail(email: string) {
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    throw new Error('邮箱格式不正确')
  }
}

function getUid(user: Record<string, unknown> | null) {
  return String(user?.uid || user?.userId || user?._id || '')
}

function normalizeAuthError(error: unknown) {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return '账号操作失败，请查看控制台日志'
}

export async function getCurrentAuthUser() {
  await ensureCloudbaseAuth()
  return getCloudbaseClientUser()
}

export async function sendEmailCode(email: string) {
  const normalizedEmail = normalizeEmail(email)
  assertEmail(normalizedEmail)
  try {
    await ensureCloudbaseAuth()
    const auth = authInstance()
    const verificationInfo = (await auth.getVerification({ email: normalizedEmail } as never)) as VerificationInfo
    emailVerificationMap.set(normalizedEmail, verificationInfo)
    console.info('[Auth] email verification sent', {
      email: normalizedEmail,
      verificationId: verificationInfo.verification_id,
      isUser: verificationInfo.is_user,
    })
    return true
  } catch (error) {
    console.error('[Auth] sendEmailCode failed', error)
    throw new Error(normalizeAuthError(error))
  }
}

export async function loginWithEmailCode(email: string, code: string): Promise<EmailAuthResult> {
  const normalizedEmail = normalizeEmail(email)
  assertEmail(normalizedEmail)
  if (!code.trim()) throw new Error('验证码不能为空')

  try {
    await ensureCloudbaseAuth()
    const oldUser = getCloudbaseClientUser()
    const oldUid = getUid(oldUser)
    const verificationInfo = emailVerificationMap.get(normalizedEmail)
    if (!verificationInfo) {
      throw new Error('请先获取邮箱验证码')
    }

    const auth = authInstance()
    await auth.signInWithEmail({
      verificationInfo,
      verificationCode: code.trim(),
      email: normalizedEmail,
    })
    emailVerificationMap.delete(normalizedEmail)
    const newUser = await refreshCloudbaseClientUser()
    const newUid = getUid(newUser)
    return { oldUid, newUid, uidChanged: Boolean(oldUid && newUid && oldUid !== newUid), user: newUser }
  } catch (error) {
    console.error('[Auth] loginWithEmailCode failed', error)
    throw new Error(normalizeAuthError(error))
  }
}

export async function logout() {
  try {
    const auth = authInstance()
    await auth.signOut()
    resetCloudbaseAuthCache()
    await ensureCloudbaseAuth()
  } catch (error) {
    console.error('[Auth] logout failed', error)
    throw new Error(normalizeAuthError(error))
  }
}
