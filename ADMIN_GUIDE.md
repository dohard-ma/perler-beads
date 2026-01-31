# 拼豆 AI 系统 - 管理后台部署指南

## 数据库初始化

### 1. 配置环境变量

复制 `.env.example` 为 `.env` 并填写数据库连接信息：

```bash
cp .env.example .env
```

编辑 `.env` 文件：

```env
DATABASE_URL="mysql://username:password@localhost:3306/perler_beads"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
```

### 2. 推送数据库架构

```bash
pnpm db:push
```

### 3. 初始化系统数据（种子数据）

运行种子脚本创建默认管理员和系统配置：

```bash
pnpm db:seed
```

这将创建：
- 默认超级管理员账号：`super_admin` / `admin123456`
- 系统配置项（限流时间等）
- 示例风格配置

## 启动开发服务器

```bash
pnpm dev
```

访问：
- 前端用户界面：`http://localhost:3000`
- 管理后台登录：`http://localhost:3000/admin/login`

## 管理后台功能

### 登录信息

- **默认账号**：`super_admin`
- **默认密码**：`admin123456`
- **角色**：系统管理员（SYSTEM_ADMIN）

⚠️ **重要**：首次登录后请立即修改密码！

### 功能模块

#### 1. 数据概览（Dashboard）
- 查看今日生成量、活跃邀请码数量
- 7 日活跃趋势图
- 最近创建的邀请码列表

#### 2. 邀请码管理（Codes）
- 生成新邀请码（NanoID 10位，无混淆字符）
- 查看邀请码列表和额度消耗
- 启用/禁用邀请码
- 删除邀请码

#### 3. 生成记录日志（Logs）
- 查看所有生成记录
- 导出 CSV 格式日志
- 分页浏览

#### 4. 风格提示词配置（Styles）- 仅系统管理员
- 编辑 AI 生成提示词（Prompt）
- 管理负面提示词（Negative Prompt）
- 版本管理（手动升级版本号）
- 启用/禁用风格

#### 5. 推广员管理（Promoters）- 仅系统管理员
- 创建推广员账号
- 重置推广员密码
- 冻结/激活推广员
- 查看推广员发码统计

#### 6. 系统全局设置（Config）- 仅系统管理员
- 静默截流时长设置
- 新邀请码默认额度
- 系统维护模式开关
- AI API 配置

### 角色权限

#### 系统管理员（SYSTEM_ADMIN）
- 访问所有功能模块
- 管理推广员账号
- 配置系统全局设置
- 编辑风格提示词

#### 推广员（PROMOTER）
- 生成邀请码
- 查看自己创建的邀请码
- 查看数据统计（仅自己的数据）
- 查看生成日志（仅自己邀请码的记录）

## 生产部署

### 1. 构建项目

```bash
pnpm build
```

### 2. 启动生产服务器

```bash
pnpm start
```

### 3. 安全注意事项

1. **更改 JWT 密钥**：在 `.env` 中设置强密码
2. **数据库安全**：使用安全的数据库密码，限制访问权限
3. **HTTPS**：生产环境务必使用 HTTPS
4. **修改默认密码**：首次登录后立即修改 `super_admin` 的密码

## API 路由

### 管理员认证
- `POST /api/admin/login` - 登录
- `POST /api/admin/logout` - 退出登录

### 邀请码管理
- `GET /api/admin/codes` - 获取邀请码列表
- `POST /api/admin/codes` - 生成新邀请码
- `PATCH /api/admin/codes/[id]` - 更新邀请码
- `DELETE /api/admin/codes/[id]` - 删除邀请码

### 日志管理
- `GET /api/admin/logs` - 获取生成日志（支持分页）

### 风格管理（系统管理员）
- `GET /api/admin/styles` - 获取风格列表
- `POST /api/admin/styles` - 创建新风格
- `PATCH /api/admin/styles/[id]` - 更新风格
- `POST /api/admin/styles/[id]/publish` - 发布新版本

### 推广员管理（系统管理员）
- `GET /api/admin/promoters` - 获取推广员列表
- `POST /api/admin/promoters` - 创建推广员
- `PATCH /api/admin/promoters/[id]` - 更新推广员
- `POST /api/admin/promoters/[id]/reset-password` - 重置密码

### 系统配置（系统管理员）
- `GET /api/admin/config` - 获取系统配置
- `POST /api/admin/config` - 批量更新配置

## 数据库架构

详见 `prisma/schema.prisma`

主要表：
- `Admin` - 管理员（系统管理员和推广员）
- `AccessCode` - 邀请码
- `Style` - AI 风格配置
- `SystemConfig` - 系统全局配置
- `GenerationLog` - 生成记录日志

## 技术栈

- **框架**：Next.js 15 (App Router)
- **UI**：React 19 + Tailwind CSS
- **数据库**：MySQL + Prisma ORM
- **认证**：JWT (jose)
- **密码加密**：bcryptjs
- **邀请码生成**：nanoid

## 故障排除

### 数据库连接失败
检查 `DATABASE_URL` 是否正确，确保 MySQL 服务已启动

### 登录失败
1. 确认已运行 `pnpm db:seed`
2. 检查 JWT_SECRET 环境变量
3. 清除浏览器 Cookie

### 权限问题
确认当前登录角色，系统管理员专属功能对推广员不可见

## 更多帮助

详细的业务逻辑和设计说明，请参考：
- `二开计划.md` - 完整的产品需求文档
- `DATABASE_SETUP.md` - 数据库设计文档
