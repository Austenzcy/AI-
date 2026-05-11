# AGENTS.md

## Project Overview

This project is a Linear Algebra Learning Assistant website.

It is a structured problem-bank platform for students. Users can create their own problem banks, define hierarchical structures such as 大类 / 题型 / 小技巧, add questions under nodes, and set banks as private or public.

This project is not a generic file storage website and not a generic AI chatbot. Its core value is helping students organize, search, share, and review structured linear algebra problem types.

The first MVP focuses on:
- Vue 3 + Vite frontend
- Tencent CloudBase backend
- CloudBase database
- CloudBase cloud functions
- CloudBase static website hosting
- structured problem-bank CRUD
- public bank marketplace
- copying public banks to personal banks
- basic question search
- AI assistant page as placeholder only

## Tech Stack

Frontend:
- Vue 3
- Vite
- TypeScript
- Vue Router
- Element Plus
- Pinia if needed

Backend:
- Tencent CloudBase
- CloudBase Database
- CloudBase Cloud Functions
- CloudBase Static Website Hosting
- CloudBase Cloud Storage, reserved for later file/image uploads
- CloudBase Authentication, reserved for later formal login

## Product Positioning

The product should be designed as a student-friendly learning tool.

The key user flow is:

1. A user creates a problem bank.
2. The user creates a hierarchical structure inside the bank.
3. The hierarchy usually follows 大类 / 题型 / 小技巧, but should be flexible enough for future custom structures.
4. The user adds questions under structure nodes.
5. Each question can include question text, solution idea, detailed answer, tags, source, and difficulty.
6. The user can keep the bank private or make it public.
7. Public banks can be viewed by other users.
8. Public banks can be copied into another user's personal workspace.
9. AI features will later help with solving, tagging, and finding similar questions.

## MVP Scope

### Must Implement in MVP

- Home page
- My Banks page
- Public Banks page
- Bank View page
- Bank Edit page
- Search page
- AI Assistant placeholder page
- Create, read, update, and delete problem banks
- Create, read, update, and delete structure nodes
- Create, read, update, and delete questions
- Set problem banks as private or public
- Show public banks in public marketplace
- View public banks
- Copy public banks into personal banks
- Basic search across accessible questions

### Do Not Implement in MVP Unless Explicitly Asked

- Real DeepSeek API calls
- Real AI answer generation
- PDF export
- PDF watermarking
- OCR
- Automatic parsing of uploaded notes
- Vector database
- Complex RAG system
- Payment system
- Complex admin dashboard
- Advanced class/school permission system

## Core Routes

Use the following routes:

- `/`  
  Home page

- `/my-banks`  
  My problem banks

- `/public-banks`  
  Public problem-bank marketplace

- `/bank/:bankId`  
  View a problem bank

- `/bank/:bankId/edit`  
  Edit a problem bank

- `/search`  
  Search questions

- `/ai-assistant`  
  AI assistant placeholder page

- `/profile`  
  User profile page, optional for MVP

## Core Pages

### Home Page

The home page should include:

- Product name: 线性代数学习助手
- Short description: 创建、整理、共享你的线性代数题型库
- Main buttons:
  - 进入我的题库
  - 浏览公开题库
  - 新建题库
- Feature cards:
  - 自定义题库结构
  - 添加题目和解析
  - 公开/私有题库
  - 题目标签搜索
  - 后续 AI 解答与相似题推荐

The design should be clean, friendly, and suitable for students.

### My Banks Page

Route: `/my-banks`

Features:

- Show all banks created by current user.
- Each bank card should display:
  - Title
  - Description
  - Course
  - Visibility: private/public
  - Created time
  - Question count
  - Edit button
  - View button
  - Delete button
- Support creating a new bank.
- Support editing bank metadata.
- Support deleting a bank.
- Support changing visibility.

### Bank Edit Page

Route: `/bank/:bankId/edit`

This is the most important page.

Use a three-column layout:

Left column:
- Problem-bank structure tree
- Shows nodes such as 大类 / 题型 / 小技巧 / 其他
- Supports adding nodes
- Supports renaming nodes
- Supports deleting nodes
- Supports ordering nodes by `order`
- Drag sorting can be skipped in MVP

Middle column:
- Question list under the selected node
- Shows title, tags, difficulty, source, updated time
- Supports adding questions
- Supports deleting questions
- Supports searching current node questions
- Supports filtering by tags

Right column:
- Question editor
- Fields:
  - title
  - questionText
  - idea
  - answerText
  - tags
  - difficulty
  - source
  - nodeId
  - bankId
  - createdAt
  - updatedAt

Use textarea fields for question text, solution idea, and detailed answer in MVP. The code structure should allow replacing them with a Markdown editor later.

### Bank View Page

Route: `/bank/:bankId`

Features:

- Display bank title, author, description, and visibility.
- Show structure tree on the left.
- Show questions on the right.
- Support expanding and collapsing detailed answers.
- Support tag search.
- If the current user is the author, show an “编辑题库” button.

### Public Banks Page

Route: `/public-banks`

Features:

- Show all banks where `visibility = "public"`.
- Each bank card should display:
  - Title
  - Author
  - Description
  - Course
  - School
  - Question count
  - Tags
  - View button
  - Copy to My Banks button
- Support searching by:
  - Title
  - Author
  - Tag
  - Course

Copy behavior:
- Copy bank metadata.
- Copy all nodes.
- Copy all questions.
- Change `authorId` to current user.
- Change `authorName` to current user.
- Add `originalBankId`.
- Add `originalAuthorName`.
- New copied bank should default to `visibility = "private"`.

### Search Page

Route: `/search`

Features:

- Search questions in current user's private banks and all public banks.
- Search fields:
  - title
  - questionText
  - idea
  - tags
  - source
- Search results should display:
  - Question title
  - Belonging bank
  - Belonging node
  - Tags
  - Source
  - View button

MVP can use simple database query or frontend filtering. Complex full-text search is not required.

### AI Assistant Placeholder Page

Route: `/ai-assistant`

This page should be a placeholder in MVP.

UI should include:

- Input box where users can ask questions such as:
  - 这道题是什么类型？
  - 帮我找几道基础解系证明题
  - 低秩扰动题一般怎么做？
- Answer display area
- Related questions area

MVP should show placeholder text:

“AI 功能将在后续版本接入。当前可以先使用题库搜索功能。”

Reserve these backend function names for future:

- `aiAnswer`
- `suggestTags`
- `findSimilarQuestions`

Do not implement real AI calls in MVP.

## Database Collections

Use these CloudBase collections.

### users

```ts
interface User {
  _id: string
  nickname: string
  school?: string
  major?: string
  className?: string
  avatarUrl?: string
  createdAt: Date
  updatedAt: Date
}
```

### banks

```ts
interface Bank {
  _id: string
  title: string
  description: string
  course: string
  school?: string
  authorId: string
  authorName: string
  visibility: 'private' | 'public'
  originalBankId?: string | null
  originalAuthorName?: string | null
  questionCount: number
  tags: string[]
  createdAt: Date
  updatedAt: Date
}
```

### bank_nodes

```ts
interface BankNode {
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

### questions

```ts
interface Question {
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

### favorites

Optional for MVP.

```ts
interface Favorite {
  _id: string
  userId: string
  targetType: 'bank' | 'question'
  targetId: string
  createdAt: Date
}
```

## Permission Rules

MVP permission logic:

### Private Banks

Only the author can view and edit private banks.

Condition:

```ts
bank.authorId === currentUserId
```

### Public Banks

Everyone can view public banks.

Only the author can edit public banks.

Other users can copy public banks into their own workspace.

### Questions

Question permissions inherit from their parent bank.

### Nodes

Node permissions inherit from their parent bank.

### Delete

Only the author can delete their own banks, nodes, and questions.

If CloudBase security rules are difficult to complete in MVP, implement permission checks inside cloud functions.

## UI Rules

Use a clean student-learning style.

General rules:

- Use Chinese UI labels.
- Keep the interface simple and clear.
- Do not make it look like a complicated enterprise admin system.
- Prioritize desktop layout.
- Mobile support can be basic in MVP.
- Use enough spacing for reading math questions.
- Use cards for banks and questions.
- Use a three-column layout for the bank editor.

Common Chinese labels:

- 线性代数学习助手
- 我的题库
- 公开题库
- 新建题库
- 编辑题库
- 查看题库
- 删除题库
- 复制到我的题库
- 大类
- 题型
- 小技巧
- 其他
- 题目正文
- 解题思路
- 详细解析
- 标签
- 来源
- 难度
- 基础
- 中等
- 困难
- 私有
- 公开

## Coding Rules

- Prefer TypeScript.
- Keep files small and understandable.
- Do not put secrets or API keys in frontend code.
- Use placeholder names for CloudBase environment variables, such as `ENV_ID`.
- Keep AI-related code behind cloud functions in the future.
- Do not hardcode real API keys.
- Explain changed files after each major feature.
- Prefer small, reviewable changes.
- Do not over-engineer authentication in MVP.
- Do not introduce unnecessary dependencies.
- Make the project easy to run locally.
- Make deployment to CloudBase straightforward.

## CloudBase Rules

Use CloudBase for:

- Static website hosting
- Database
- Cloud functions
- Cloud storage, later
- Authentication, later

Do not rely on foreign CDN resources in production.

Avoid using:

- unpkg
- jsDelivr
- CDNJS
- Google Fonts
- GitHub raw links as runtime assets

All frontend dependencies should be installed through npm and bundled into the final build.

For China mainland development, prefer npm mirror:

```bash
npm config set registry https://registry.npmmirror.com
```

## Future Reserved Features

The code structure should allow these features later, but do not implement unless requested:

### AI Features

- DeepSeek integration
- Tencent Hunyuan integration
- AI question answering
- AI tag suggestion
- AI problem type recognition
- Similar question recommendation
- RAG over past exam papers

### File Features

- Upload images
- Upload PDF notes
- Upload Word notes
- Parse notes into questions
- Export problem bank as PDF
- Add author watermark to exported PDF

### Permission Features

- Class-visible banks
- School-visible banks
- Admin review of public banks
- Report inappropriate content

### Math Features

- KaTeX or MathJax rendering
- Markdown editor
- Formula-friendly question editor

## Testing Checklist

After implementing features, verify:

1. The website can start locally.
2. The home page loads correctly.
3. A user can create a bank.
4. A user can edit bank metadata.
5. A user can delete a bank.
6. A user can create a root node.
7. A user can create a child node.
8. A user can rename a node.
9. A user can delete a node.
10. A user can create a question under a node.
11. A user can edit question title, text, idea, answer, tags, source, and difficulty.
12. A user can delete a question.
13. A user can set a bank public.
14. Public banks appear on the public banks page.
15. Public banks can be viewed by other users.
16. Public banks can be copied into the current user's banks.
17. Search can find questions by title, tags, source, and question text.
18. The AI assistant page displays placeholder content.
19. No API key is exposed in frontend code.
20. The production build succeeds.

## Development Order

Implement in this order:

1. Project setup
2. Basic layout and router
3. Home page
4. My Banks page
5. Bank CRUD
6. Bank Edit page layout
7. Node CRUD
8. Question CRUD
9. Bank View page
10. Public Banks page
11. Copy public bank
12. Search page
13. AI Assistant placeholder page
14. CloudBase deployment check

## MVP Acceptance Criteria

The MVP is complete if:

1. Users can create problem banks.
2. Users can create hierarchical structures inside banks.
3. Users can add questions under nodes.
4. Users can edit question text, idea, answer, tags, source, and difficulty.
5. Users can set banks as private or public.
6. Public banks appear in the public marketplace.
7. Public banks can be viewed.
8. Public banks can be copied into personal banks.
9. Questions can be searched.
10. AI page exists as a placeholder.
11. The app can be built and deployed to CloudBase.
