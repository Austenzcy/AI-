export function parseTags(value: string | string[]) {
  if (Array.isArray(value)) return value.map((tag) => tag.trim()).filter(Boolean)
  return value
    .split(/[,，\s]+/)
    .map((tag) => tag.trim())
    .filter(Boolean)
}

export function stringifyTags(tags: string[]) {
  return tags.join('，')
}

export function uniqueTags(items: Array<{ tags: string[] }>) {
  return Array.from(new Set(items.flatMap((item) => item.tags))).filter(Boolean)
}
