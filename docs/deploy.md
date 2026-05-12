# CloudBase 部署步骤

## 1. 安装 CloudBase CLI

```bash
npm install -g @cloudbase/cli
```

如果安装依赖较慢，可以使用 npm 镜像：

```bash
npm config set registry https://registry.npmmirror.com
```

## 2. 登录 CloudBase

```bash
tcb login
```

## 3. 创建数据库集合

在 CloudBase 控制台创建以下集合：

```text
users
banks
bank_nodes
questions
favorites
```

## 4. 配置环境 ID

检查 `.env.production`：

```env
VITE_DATA_MODE=cloudbase
VITE_CLOUDBASE_ENV_ID=ENV_ID
```

将 `ENV_ID` 替换为你的 CloudBase 环境 ID。

同时检查 `cloudbaserc.json`：

```json
{
  "envId": "ENV_ID"
}
```

同样替换为真实环境 ID。

不要在前端配置任何后端密钥。

## 5. 部署云函数

```bash
tcb fn deploy bankApi
tcb fn deploy aiAnswer
tcb fn deploy suggestTags
tcb fn deploy findSimilarQuestions
```

`bankApi` 覆盖当前 MVP 的核心业务：

- 题库 CRUD
- 节点 CRUD
- 题目 CRUD
- 公开题库查询
- 模板创建节点
- 复制公开题库
- 收藏和取消收藏
- 收藏量、浏览量、复制量更新

AI 相关函数当前仍为占位 mock，不调用真实模型。

## 6. 构建前端

```bash
npm run build
```

构建产物输出到：

```text
dist
```

## 7. 部署静态网站

```bash
tcb hosting deploy dist
```

当前路由使用 hash 模式，部署到 CloudBase 静态托管后刷新页面不会因为 history fallback 缺失而 404。

## 8. 线上测试清单

部署后建议按顺序测试：

1. 首页可以打开。
2. 用户信息页可以保存昵称。
3. 可以创建空白题库，且不会自动生成节点。
4. 可以从模板创建题库，节点结构自动生成。
5. 可以创建、重命名、删除节点。
6. 可以创建、编辑、删除题目。
7. 可以将题库设置为公开。
8. 公开题库会出现在公开广场。
9. `class` 可见性题库不会出现在公开广场。
10. 可以收藏和取消收藏公开题库。
11. 收藏量正确增加和减少，且不会小于 0。
12. 公开题库按收藏量、复制量、更新时间排序。
13. 可以复制公开题库到我的题库。
14. 被复制的原题库 `copyCount` 增加。
15. 复制出来的新题库默认为私有，`favoriteCount`、`viewCount`、`copyCount` 均为 0。
16. 搜索页可以搜索自己的题库和公开题库中的题目。
17. AI 助手页只显示占位提示，不调用真实 AI。
