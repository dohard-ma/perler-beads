# 管理后台快速启动指南

## 第一步：安装依赖

```bash
pnpm install
```

## 第二步：配置数据库

创建 `.env` 文件（可以复制 `.env.example`）：

```env
DATABASE_URL="mysql://username:password@localhost:3306/perler_beads"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
```

## 第三步：初始化数据库

```bash
# 推送数据库架构
pnpm db:push

# 初始化系统数据（创建管理员账号等）
pnpm db:seed
```

## 第四步：启动开发服务器

```bash
pnpm dev
```

## 第五步：访问管理后台

打开浏览器访问：**http://localhost:3000/admin/login**

### 默认登录信息

**超级管理员：**
- 用户名：`super_admin`
- 密码：`admin123456`

**推广员示例：**
- 用户名：`promoter_demo`
- 密码：`promoter123`

⚠️ **首次登录后请立即修改密码！**

## 功能概览

### 所有角色可用
- 📊 **数据概览** - 查看生成统计和趋势
- 🎫 **邀请码管理** - 生成和管理邀请码
- 📝 **生成记录** - 查看生成日志

### 仅系统管理员
- 🎨 **风格配置** - 管理 AI 提示词和版本
- 👥 **推广员管理** - 创建和管理推广员账号
- ⚙️ **系统设置** - 全局配置（限流、API等）

## 项目结构

```
src/
├── app/
│   ├── admin/
│   │   ├── (dashboard)/        # 管理后台主界面
│   │   │   ├── layout.tsx      # 布局和权限保护
│   │   │   ├── dashboard/      # 数据概览
│   │   │   ├── codes/          # 邀请码管理
│   │   │   ├── logs/           # 生成记录
│   │   │   ├── styles/         # 风格配置（管理员）
│   │   │   ├── promoters/      # 推广员管理（管理员）
│   │   │   └── config/         # 系统设置（管理员）
│   │   ├── login/              # 登录页面
│   │   └── page.tsx            # 重定向到 dashboard
│   └── api/admin/              # 管理后台 API
├── components/admin/           # 管理后台组件
├── lib/
│   ├── auth.ts                 # 认证工具（JWT）
│   ├── nanoid.ts               # 邀请码生成
│   └── prisma.ts               # 数据库客户端
├── middleware.ts               # 路由保护中间件
└── ...
```

## 常见问题

### Q: 数据库连接失败？
A: 检查 `.env` 中的 `DATABASE_URL` 是否正确，确保 MySQL 服务已启动。

### Q: 登录后提示无权限？
A: 确保已运行 `pnpm db:seed` 初始化管理员账号。

### Q: 推广员看不到某些菜单？
A: 正常现象。风格配置、推广员管理、系统设置仅对系统管理员开放。

## 更多文档

- 📖 [完整部署指南](./ADMIN_GUIDE.md)
- 📋 [产品需求文档](./二开计划.md)
- 🗄️ [数据库设计](./DATABASE_SETUP.md)

## 技术栈

- Next.js 15 (App Router)
- React 19
- Tailwind CSS 4
- Prisma ORM
- MySQL
- JWT (jose)
- bcryptjs
- nanoid
