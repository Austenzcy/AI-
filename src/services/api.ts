import { cloudbaseApi } from './cloudbaseApi'
import { localApi } from './localStore'

export type AppApi = typeof localApi

export const api: AppApi = import.meta.env.VITE_DATA_MODE === 'cloudbase' ? (cloudbaseApi as AppApi) : localApi
