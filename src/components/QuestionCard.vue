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
      <p class="text-block">{{ question.questionText || '暂无题目正文' }}</p>
    </section>
    <section v-if="question.idea">
      <h4>解题思路</h4>
      <p class="text-block">{{ question.idea }}</p>
    </section>
    <el-collapse>
      <el-collapse-item title="详细解析" name="answer">
        <p class="text-block">{{ question.answerText || '暂无详细解析' }}</p>
      </el-collapse-item>
    </el-collapse>
  </article>
</template>

<script setup lang="ts">
import type { Difficulty, Question } from '@/types/models'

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
</style>
