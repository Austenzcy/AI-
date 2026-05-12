import { api } from './api'

export const materialService = {
  listMaterials: api.listMaterials,
  createMaterial: api.createMaterial,
  incrementMaterialDownloadCount: api.incrementMaterialDownloadCount,
  deleteMaterial: api.deleteMaterial,
}
