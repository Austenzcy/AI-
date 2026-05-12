# 数据库集合设计

## users

保存用户基础信息。第一版可通过 CloudBase OpenID 或本地生成用户 ID 区分用户。

主要字段：

```ts
{
  _id: string
  nickname: string
  school?: string
  major?: string
  classId?: string | null
  className?: string | null
  avatarUrl?: string
  createdAt: Date
  updatedAt: Date
}
```

`classId` 和 `className` 用于未来“班级内公开”，当前只预留。

## banks

保存题库元信息、公开状态、模板来源和统计数据。

主要字段：

```ts
{
  _id: string
  title: string
  description: string
  course: string
  school?: string
  authorId: string
  authorName: string
  visibility: 'private' | 'class' | 'public'
  classId?: string | null
  className?: string | null
  originalBankId?: string | null
  originalAuthorName?: string | null
  createdFromTemplate?: boolean
  templateId?: string | null
  questionCount: number
  favoriteCount: number
  viewCount: number
  copyCount: number
  tags: string[]
  createdAt: Date
  updatedAt: Date
}
```

说明：

- `private`：仅作者可见。
- `class`：未来班级内公开，当前按私有处理，不进入公开广场。
- `public`：所有用户可查看，可收藏，可复制。
- `createdFromTemplate` 和 `templateId` 记录是否由内置模板创建。
- `favoriteCount`、`viewCount`、`copyCount` 用于公开题库排序和展示。

## bank_nodes

保存题库内的树状结构。

主要字段：

```ts
{
  _id: string
  bankId: string
  parentId: string | null
  nodeName: string
  nodeType: '大类' | '题型' | '小技巧' | '其他'
  description?: string
  order: number
  createdAt: Date
  updatedAt: Date
}
```

模板创建题库时，系统会根据模板递归生成 `bank_nodes`，并正确写入 `bankId`、`parentId` 和 `order`。

## questions

保存题目正文、解题思路、详细解析、标签、难度和来源。

主要字段：

```ts
{
  _id: string
  bankId: string
  nodeId: string
  title: string
  questionText: string
  idea: string
  answerText: string
  tags: string[]
  difficulty: '基础' | '中等' | '困难'
  source: string
  images: string[]
  createdAt: Date
  updatedAt: Date
}
```

`images` 仅预留给后续图片上传。

## favorites

保存公开题库收藏记录。

主要字段：

```ts
{
  _id: string
  userId: string
  targetType: 'bank'
  targetId: string
  createdAt: Date
}
```

约定：

- 同一个 `userId` 对同一个 `targetId` 只能收藏一次。
- 收藏时对应 `banks.favoriteCount + 1`。
- 取消收藏时对应 `banks.favoriteCount - 1`，且不小于 0。
