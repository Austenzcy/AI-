# 部署到 CloudBase

## 本地运行

```bash
npm install
npm run dev
```

## 生产构建

```bash
npm run build
```

## 云函数部署

```bash
tcb fn deploy bankApi
tcb fn deploy aiAnswer
tcb fn deploy suggestTags
tcb fn deploy findSimilarQuestions
```

## 静态网站部署

```bash
tcb hosting deploy dist
```

如果在中国大陆网络环境安装依赖较慢，可以先执行：

```bash
npm config set registry https://registry.npmmirror.com
```
