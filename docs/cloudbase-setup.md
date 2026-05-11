# CloudBase 初始化和配置

1. 在腾讯云 CloudBase 创建环境，记录环境 ID。
2. 创建集合：`users`、`banks`、`bank_nodes`、`questions`、`favorites`。
3. 复制 `.env.example` 为 `.env.production`，将 `VITE_DATA_MODE` 改为 `cloudbase`，并填写 `VITE_CLOUDBASE_ENV_ID`。
4. 将 `cloudbaserc.json` 中的 `ENV_ID` 替换为你的环境 ID。
5. 本地开发不配置 CloudBase 也可以运行，默认使用 `localStorage` 模拟数据。

生产环境不要在前端写入任何密钥。后续 DeepSeek、腾讯混元等 API Key 应放在云函数环境变量中。
