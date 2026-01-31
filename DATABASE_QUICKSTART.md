# 数据库集成 - 快速开始

## ✅ 已完成的配置

1. **Prisma Schema** (`prisma/schema.prisma`)
   - User 模型（用户管理）
   - Project 模型（拼豆项目）
   - ColorStat 模型（颜色统计）
   - 支持 SQLite/MySQL/PostgreSQL

2. **数据库工具** (`src/lib/`)
   - `prisma.ts` - Prisma 客户端单例
   - `db.ts` - 数据库操作封装

3. **种子数据** (`prisma/seed.js`)
   - 测试用户和示例项目

4. **npm 脚本** (已添加到 `package.json`)
   - `npm run db:generate` - 生成客户端
   - `npm run db:push` - 同步结构
   - `npm run db:migrate` - 创建迁移
   - `npm run db:studio` - 可视化管理
   - `npm run db:seed` - 填充数据

## 🚀 立即开始（3 步）

### 步骤 1: 创建环境配置

在项目根目录创建 `.env` 文件：

```bash
DATABASE_URL="file:./dev.db"
```

### 步骤 2: 初始化数据库

```bash
npm install
npm run db:push
```

### 步骤 3: 填充测试数据（可选）

```bash
npm run db:seed
```

完成！现在可以使用数据库了。

## 📖 使用示例

### 在 API 路由中

```typescript
// app/api/projects/route.ts
import { createProject } from '@/lib/db'

export async function POST(request: Request) {
  const body = await request.json()

  const project = await createProject({
    title: body.title,
    pixelData: body.pixelData,
    gridWidth: body.gridWidth,
    gridHeight: body.gridHeight,
    colorSystem: body.colorSystem
  })

  return Response.json(project)
}
```

### 在服务端组件中

```typescript
// app/projects/page.tsx
import { getUserProjects } from '@/lib/db'

export default async function ProjectsPage() {
  const projects = await getUserProjects('user-id')

  return (
    <div>
      {projects.map(p => (
        <div key={p.id}>{p.title}</div>
      ))}
    </div>
  )
}
```

## 🔧 常用操作

### 查看数据库

```bash
npm run db:studio
```

浏览器会自动打开 http://localhost:5555

### 修改数据模型后

```bash
npm run db:push
```

### 重置数据库

```bash
npx prisma migrate reset
```

## 📚 更多信息

详见 `DATABASE_SETUP.md` 文档。

## 🎯 下一步

1. **创建 API 路由** - 实现项目的 CRUD 接口
2. **添加认证** - 使用 NextAuth.js
3. **前端集成** - 在现有组件中保存/加载项目
4. **云端同步** - 替换 localStorage 为数据库存储
