<template>
  <article class="question-card content-card">
    <div class="question-head">
      <div>
        <h3>{{ question.title }}</h3>
        <p>{{ question.source || '未填写来源' }}</p>
      </div>
      <el-tag :type="difficultyType(question.difficulty)">{{ question.difficulty }}</el-tag>
    </div>
    <div class="tag-list">
      <el-tag v-for="tag in question.tags" :key="tag" size="small" effect="plain">{{ tag }}</el-tag>
    </div>
    <section>
      <h4>题目正文</h4>
      <RichMathContent :text="question.questionText" empty-text="暂无题目正文" />
      <div v-if="question.images?.length" class="image-grid">
        <a
          v-for="image in question.images"
          :key="image.fileID"
          class="question-image"
          :href="image.url || image.fileID"
          target="_blank"
          rel="noopener noreferrer"
        >
          <img :src="image.url || image.fileID" :alt="image.name" />
          <span>{{ image.name }}</span>
        </a>
      </div>
    </section>
    <section v-if="question.idea">
      <h4>解题思路</h4>
      <RichMathContent :text="question.idea" />
    </section>
    <el-collapse>
      <el-collapse-item title="详细解析" name="answer">
        <RichMathContent :text="question.answerText" empty-text="暂无详细解析" />
      </el-collapse-item>
    </el-collapse>
  </article>
</template>

<script setup lang="ts">
import type { Difficulty, Question } from '@/types/models'
import RichMathContent from './RichMathContent.vue'

defineProps<{
  question: Question
}>()

function difficultyType(difficulty: Difficulty) {
  if (difficulty === '基础') return 'success'
  if (difficulty === '中等') return 'warning'
  return 'danger'
}
</script>

<style scoped>
.question-card {
  padding: 18px;
}

.question-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

h3,
h4,
p {
  margin: 0;
}

h3 {
  color: #102a43;
}

h4 {
  margin: 16px 0 8px;
  color: #41586f;
}

.question-head p {
  margin-top: 6px;
  color: #7a8da0;
  font-size: 13px;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 10px;
  margin-top: 12px;
}

.question-image {
  display: grid;
  gap: 6px;
  padding: 8px;
  border: 1px solid #e2ebf3;
  border-radius: 8px;
  background: #f8fbff;
  color: #52677c;
  font-size: 12px;
}

.question-image img {
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
  border-radius: 6px;
  background: #eef3f8;
}

.question-image span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
