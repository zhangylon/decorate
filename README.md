# Decorate — 装修管家

自装装修 Web 应用，MVP 聚焦预算与采购管理。

## 技术栈

| 层 | 技术 |
|----|------|
| 前端 | Next.js 16 (App Router) + React + Tailwind CSS + shadcn/ui |
| 后端 | **TypeScript** — Next.js API Routes（与前端同仓库） |
| 数据库 | MySQL + Prisma ORM |
| 认证 | NextAuth.js (Auth.js) 邮箱密码 |

> 后端语言是 **TypeScript**，通过 Next.js API Routes 实现，无需单独维护 Python/Java 服务。

## 本地开发

### 1. 准备 MySQL 数据库

本机已安装 MySQL 时，确保服务已启动，并创建数据库（若不存在 Prisma 也会自动创建）：

```sql
CREATE DATABASE IF NOT EXISTS decorate CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 2. 配置环境变量

编辑 `web/.env`（示例，按你的账号修改）：

```env
DATABASE_URL="mysql://root:123456@localhost:3306/decorate"
DATABASE_HOST="localhost"
DATABASE_PORT=3306
DATABASE_USER="root"
DATABASE_PASSWORD="123456"
DATABASE_NAME="decorate"
AUTH_SECRET="至少32位的随机字符串"
NEXTAUTH_URL="http://localhost:3000"
```

### 3. 安装依赖并同步表结构

```bash
cd web
npm install
npm run db:push
```

### 4. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## 功能

- 用户注册 / 登录
- 预算模板与分项管理、仪表盘
- 即时支出录入（手机优化）
- 采购看板（Kanban）与 Excel 导入
- 邀请制协作（Owner / Member / Viewer）
- 站内通知（超支预警、采购提醒）

## UI 风格

浅色生产力风：Teal 主色 + Orange CTA，Plus Jakarta Sans 字体。详见 `design-system/decorate/MASTER.md`。

## 生产部署

- 前端 + API：Vercel 或 Node 自托管
- 数据库：MySQL（本机或云托管）
- 设置环境变量：`DATABASE_URL`、`AUTH_SECRET`、`NEXTAUTH_URL`

```bash
npm run build
npm start
```

## 项目结构

```
decorate/
├── docker-compose.yml      # 本地 PostgreSQL
├── design-system/          # UI 设计系统
├── openspec/               # OpenSpec 变更文档
└── web/                    # Next.js 应用
    ├── prisma/             # 数据模型
    └── src/
        ├── app/            # 页面与 API Routes
        ├── components/     # UI 组件
        └── lib/            # 业务逻辑
```
