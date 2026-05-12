import { api } from './api'

export const questionService = {
  createQuestion: api.createQuestion,
  updateQuestion: api.updateQuestion,
  deleteQuestion: api.deleteQuestion,
  listFeaturedQuestions: api.listFeaturedQuestions,
}
