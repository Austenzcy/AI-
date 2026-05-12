# CloudBase 初始化和配置说明

## 目标

生产环境使用腾讯云 CloudBase：

- 前端部署到 CloudBase 静态网站托管。
- 后端接口通过 CloudBase 云函数提供。
- 业务数据存储在 CloudBase 数据库集合中。
- 前端不写入任何密钥或 API Key。

## 环境变量

本地开发默认使用 `localStorage` 模拟数据：

```env
VITE_DATA_MODE=local
VITE_CLOUDBASE_ENV_ID=ENV_ID
```

生产部署使用 CloudBase：

```env
VITE_DATA_MODE=cloudbase
VITE_CLOUDBASE_ENV_ID=ENV_ID
```

部署前请复制或检查 `.env.production`，将 `ENV_ID` 替换为你的 CloudBase 环境 ID。不要在前端写入 `CLOUD_SECRET_ID`、`CLOUD_SECRET_KEY`、DeepSeek Key 或其他后端密钥。

## CloudBase 配置文件

`cloudbaserc.json` 中也包含环境 ID 占位符：

```json
{
  "envId": "ENV_ID"
}
```

部署前将 `ENV_ID` 替换为真实 CloudBase 环境 ID。

## 云函数

当前需要部署的云函数：

- `bankApi`：题库、节点、题目、公开广场、复制、收藏等核心业务接口。
- `aiAnswer`：AI 回答占位函数，当前只返回 mock。
- `suggestTags`：标签推荐占位函数，当前只返回 mock。
- `findSimilarQuestions`：相似题推荐占位函数，当前只返回 mock。

真实 AI、PDF、水印、OCR 仍未接入。
