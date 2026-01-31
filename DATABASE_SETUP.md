# 数据库配置说明

由于 `.env` 文件被 git 忽略，请手动创建配置文件。

## 快速开始

### 1. 创建环境配置文件

在项目根目录创建 `.env` 文件（用于本地开发）：

```bash
# .env
DATABASE_URL="file:./dev.db"
NODE_ENV="development"
```

### 2. 选择数据库类型

#### SQLite（推荐用于开发）
- 无需安装额外软件
- 文件数据库，简单快速
- 配置：`DATABASE_URL="file:./dev.db"`
- 修改 `prisma/schema.prisma` 中 `datasource db` 的 `provider = "sqlite"`

#### MySQL（推荐用于生产）
```bash
DATABASE_URL="mysql://username:password@localhost:3306/perler_beads"
```
- 修改 `prisma/schema.prisma` 中 `datasource db` 的 `provider = "mysql"`

#### PostgreSQL
```bash
DATABASE_URL="postgresql://username:password@localhost:5432/perler_beads"
```
- 修改 `prisma/schema.prisma` 中 `datasource db` 的 `provider = "postgresql"`

### 3. 安装依赖

```bash
npm install
# 或
pnpm install
```

### 4. 初始化数据库

```bash
# 生成 Prisma 客户端
npm run db:generate

# 推送数据库结构（开发环境推荐）
npm run db:push

# 或使用迁移（生产环境推荐）
npm run db:migrate
```

### 5. 填充测试数据（可选）

```bash
npm run db:seed
```

### 6. 查看数据库（可选）

```bash
npm run db:studio
```

这会在浏览器中打开 Prisma Studio，可视化查看和编辑数据。

## 可用的数据库命令

| 命令 | 说明 |
|------|------|
| `npm run db:generate` | 生成 Prisma 客户端 |
| `npm run db:push` | 同步数据库结构（不创建迁移文件） |
| `npm run db:migrate` | 创建并应用迁移 |
| `npm run db:studio` | 打开 Prisma Studio |
| `npm run db:seed` | 填充种子数据 |

## 数据模型说明

### User（用户）
- 用户基本信息
- 支持 NextAuth.js 认证

### Project（项目）
- 拼豆项目数据
- 包含像素网格、颜色配置、进度等

### ColorStat（颜色统计）
- 每个项目的颜色使用统计
- 完成进度跟踪

## 使用示例

### 在 API 路由中使用

```typescript
// app/api/projects/route.ts
import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  const projects = await prisma.project.findMany({
    take: 10,
    orderBy: { createdAt: 'desc' }
  })
  return NextResponse.json(projects)
}
```

### 在服务端组件中使用

```typescript
// app/projects/page.tsx
import { prisma } from '@/lib/prisma'

export default async function ProjectsPage() {
  const projects = await prisma.project.findMany()

  return (
    <div>
      {projects.map(project => (
        <div key={project.id}>{project.title}</div>
      ))}
    </div>
  )
}
```

### 使用工具函数

```typescript
import { createProject, getProject, updateProject } from '@/lib/db'

// 创建项目
const project = await createProject({
  title: '我的拼豆作品',
  pixelData: mappedPixelData,
  gridWidth: 100,
  gridHeight: 80,
  colorSystem: 'MARD'
})

// 获取项目
const data = await getProject(project.id)

// 更新项目
await updateProject(project.id, {
  completedCells: new Set(['0-0', '0-1']),
  totalTime: 3600
})
```

## 故障排除

### SQLite 锁定错误
如果遇到 "database is locked" 错误，确保：
1. 只有一个进程在访问数据库
2. 关闭所有 Prisma Studio 实例
3. 重启开发服务器

### 迁移错误
如果迁移失败：
```bash
# 重置数据库（警告：会删除所有数据）
npx prisma migrate reset

# 重新推送结构
npm run db:push
```

### 类型错误
如果 TypeScript 报错找不到 Prisma 类型：
```bash
npm run db:generate
```

## 生产部署

### Vercel
1. 在 Vercel 项目设置中添加环境变量 `DATABASE_URL`
2. 使用云数据库（PlanetScale、Railway、Supabase 等）
3. 在构建命令中包含 `prisma generate`

### Docker
```dockerfile
# 在 Dockerfile 中添加
RUN npm run db:generate
```

## 更多资源

- [Prisma 文档](https://www.prisma.io/docs)
- [NextAuth.js 文档](https://next-auth.js.org)
- [Prisma + Next.js 最佳实践](https://www.prisma.io/docs/guides/other/troubleshooting-orm/help-articles/nextjs-prisma-client-dev-practices)
