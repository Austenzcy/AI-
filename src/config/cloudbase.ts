import cloudbase from '@cloudbase/js-sdk'

const envId = import.meta.env.VITE_CLOUDBASE_ENV_ID || 'ENV_ID'

export const cloudbaseApp = cloudbase.init({
  env: envId,
})
