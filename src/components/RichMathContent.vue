<template>
  <div class="rich-math-content" v-html="renderedHtml" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import katex from 'katex'
import 'katex/dist/katex.min.css'

const props = defineProps<{
  text?: string
  emptyText?: string
}>()

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function renderFormula(formula: string, displayMode: boolean) {
  try {
    return katex.renderToString(formula, {
      displayMode,
      throwOnError: false,
      strict: false,
      output: 'html',
    })
  } catch (error) {
    console.error('[RichMathContent] 公式渲染失败，已显示原始内容', error)
    return escapeHtml(displayMode ? `$$${formula}$$` : `$${formula}$`)
  }
}

function renderText(raw: string) {
  const normalized = raw.replace(/\r\n/g, '\n')
  const tokens: string[] = []
  let index = 0
  const pattern = /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$[^$\n]+?\$)/g
  let match: RegExpExecArray | null

  while ((match = pattern.exec(normalized))) {
    const plain = normalized.slice(index, match.index)
    tokens.push(escapeHtml(plain).replace(/\n/g, '<br>'))

    const token = match[0]
    if (token.startsWith('$$')) {
      tokens.push(renderFormula(token.slice(2, -2).trim(), true))
    } else if (token.startsWith('\\[')) {
      tokens.push(renderFormula(token.slice(2, -2).trim(), true))
    } else {
      tokens.push(renderFormula(token.slice(1, -1).trim(), false))
    }
    index = match.index + token.length
  }

  tokens.push(escapeHtml(normalized.slice(index)).replace(/\n/g, '<br>'))
  return tokens.join('')
}

const renderedHtml = computed(() => {
  const text = props.text?.trim()
  if (!text) return `<span class="rich-empty">${escapeHtml(props.emptyText || '暂无内容')}</span>`
  return renderText(text)
})
</script>

<style scoped>
.rich-math-content {
  color: #263f57;
  line-height: 1.8;
  white-space: normal;
  word-break: break-word;
}

.rich-math-content :deep(.katex-display) {
  margin: 10px 0;
  overflow-x: auto;
  overflow-y: hidden;
}

.rich-math-content :deep(.rich-empty) {
  color: #8a9bae;
}
</style>
