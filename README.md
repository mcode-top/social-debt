# 人情债管理系统（Social Debt Manager）

一个面向手机用户的人情往来管理应用：

- 支持好友关系管理
- 支持积分支付 / 索取
- 支持积分请求“待对方确认”后生效（更安全、更合理）
- 支持按好友查看往来明细和缘由

---

## 1. 当前实现状态

本仓库已落地为 **pnpm Monorepo**，并完成可用 MVP：

- 后端：NestJS + TypeORM + PostgreSQL + JWT
- 前端：Vue 3 + Vite + **Quasar**（移动端风格）

目录结构：

```txt
social-debt/
├─ apps/
│  ├─ server/   # Nest API
│  └─ web/      # Vue + Quasar
├─ pnpm-workspace.yaml
└─ docker-compose.yml
```

---

## 2. 核心安全流程（已实现）

### 2.1 为什么要“确认”

你提出的问题非常关键：

> 支付和索取不应一发起就直接扣减积分。

系统现在采用了“请求 -> 对方确认 -> 生效”的流程。

### 2.2 新交易状态

交易状态：

- `pending`：待确认
- `confirmed`：已确认（才计入结算）
- `rejected`：已拒绝（不计入结算）

### 2.3 结算规则

仅 `confirmed` 交易计入：

- 好友余额
- 整体结算
- 个人结算

---

## 3. 前端页面（Quasar 移动端）

底部导航四个主页面：

1. **好友列表**：查看好友头像、余额、最近确认交易；可点进好友详情
2. **搜索好友**：独立搜索页，按 UID / 昵称查找并添加
3. **积分往来**：
   - 发起支付/索取请求（有“下一步确认”“确认发起”按钮）
   - 查看“待我确认”请求，并执行确认/拒绝
   - 查看往来记录（按状态过滤）
4. **个人信息**：头像、昵称、UID 与个人统计

好友详情页：

- 展示该好友头像、余额、统计
- 展示往来记录和缘由（不含聊天功能）

---

## 4. 登录方式（已实现）

登录支持两种标识：

- UID
- 昵称

即 `identifier + password` 登录。

> 为了昵称登录可判定，昵称已做唯一约束。

---

## 5. 头像字段（已实现）

头像字段为 `avatar_url`：

- 注册时可填写
- 个人信息页可更新
- 好友列表、搜索页、好友详情、交易列表均显示头像

---

## 6. API 变更摘要

Base URL: `/api/v1`

### 认证

- `POST /auth/register`
  - body: `{ nickname, password, avatar_url? }`
- `POST /auth/login`
  - body: `{ identifier, password }` （identifier = UID 或昵称）
- `GET /auth/me`
- `PUT /auth/profile`

### 好友

- `GET /friends`
- `POST /friends`
- `DELETE /friends/:uid`
- `GET /friends/search?q=关键词`

### 交易（确认机制）

- `POST /transactions/pay`
- `POST /transactions/claim`
- `POST /transactions/:id/confirm`
- `POST /transactions/:id/reject`
- `GET /transactions/pending/confirmations`
- `GET /transactions?status=pending|confirmed|rejected`
- `GET /transactions/:uid?status=pending|confirmed|rejected`

### 结算

- `GET /settlement/overall`
- `GET /settlement/:uid`

---

## 7. 本地启动

### 7.1 依赖

- Node.js >= 18
- pnpm >= 8
- Docker（用于 PostgreSQL）

### 7.2 安装与运行

```bash
# 在仓库根目录
pnpm install

# 启动数据库
docker compose up -d

# 环境变量
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env

# 启动前后端（并行）
pnpm dev
```

访问地址：

- 前端：`http://localhost:5173`
- 后端：`http://localhost:3000/api/v1`

---

## 8. Quasar 依赖（已安装）

已执行：

```bash
pnpm add quasar @quasar/extras
pnpm add -D @quasar/vite-plugin sass-embedded@^1.93.2
```

---

## 9. 下一步建议

- 增加交易请求过期机制（超时自动失效）
- 增加“只看待确认”通知角标
- 增加头像上传（对象存储）替代 URL 手填

