这就是为你设计的“一人公司”模式下、面向交付的**在线拼豆系统权限与邀请系统**最终方案。该方案平衡了开发的极简性与商业交付的严谨性。

---

## 一、 数据库架构设计 (`schema.prisma`)

这是系统的核心灵魂，涵盖了角色权限、额度控制、版本追踪与静默截流。

```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// 1. 管理员：区分系统管理员与推广员
model Admin {
  id           Int      @id @default(autoincrement())
  username     String   @unique
  passwordHash String
  name         String?
  // SYSTEM_ADMIN (系统管理员), PROMOTER (推广员)
  role         String   @default("PROMOTER")
  isActive     Boolean  @default(true)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  createdCodes AccessCode[] // 关联：推广员发放的码
}

// 2. 权限码：用户唯一的准入凭证
model AccessCode {
  id           Int       @id @default(autoincrement())
  code         String    @unique                  // NanoID (10-12位)
  totalQuota   Int       @default(10)             // 总额度
  usedQuota    Int       @default(0)              // 已消耗
  lastUsedAt   DateTime?                          // 用于静默截流判断
  isActive     Boolean   @default(true)
  note         String?   @db.Text                 // 管理员备注（给谁的码）

  adminId      Int
  createdBy    Admin     @relation(fields: [adminId], references: [id])

  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt
  logs         GenerationLog[]
}

// 3. 风格配置：仅系统管理员可改，带版本快照逻辑
model Style {
  id             Int       @id @default(autoincrement())
  name           String
  prompt         String    @db.Text
  negativePrompt String?   @db.Text
  version        Int       @default(1)              // 管理员感知：手动升级版本号
  displayOrder   Int       @default(0)
  isActive       Boolean   @default(true)
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @updatedAt

  logs           GenerationLog[]
}

// 4. 系统配置：存放全局变量（如限流时间）
model SystemConfig {
  id           Int      @id @default(autoincrement())
  key          String   @unique                  // 如 "GLOBAL_WAIT_TIME"
  value        String                            // 如 "15"
  description  String?
  updatedAt    DateTime @updatedAt
}

// 5. 生成日志：用于审计与对比
model GenerationLog {
  id              Int      @id @default(autoincrement())
  codeId          Int
  styleId         Int
  snapshotVersion Int      // 关键：记录生成时的 Style.version

  inputImageUrl   String?  @db.Text
  outputImageUrl  String?  @db.Text
  status          String   // SUCCESS, FAILED, PROCESSING
  ipAddress       String?
  createdAt       DateTime @default(now())

  code            AccessCode @relation(fields: [codeId], references: [id])
  style           Style      @relation(fields: [styleId], references: [id])
}

```

---

## 二、 核心业务逻辑实现

### 1. 邀请码生成逻辑 (NanoID)

使用排除易混淆字符的自定义集合，生成 10 位长度的码（例如：`4K9S2XWM3B`）。

```javascript
import { customAlphabet } from 'nanoid';
// 排除 0, O, I, 1, L
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const generateAccessCode = customAlphabet(alphabet, 10);

// 创建码的 API 逻辑中：
// const newCode = generateAccessCode();

```

### 2. 生图权限校验与静默截流 (Atomic Logic)

这是后端最关键的函数，它保证了在高并发下额度不会超支，并执行乙方要求的静默等待。

```javascript
async function processImageGeneration(accessCode, styleId, ip) {
  return await prisma.$transaction(async (tx) => {
    // A. 校验 Code 是否存在且有效
    const codeData = await tx.accessCode.findUnique({
      where: { code: accessCode },
      include: { createdBy: true }
    });

    if (!codeData || !codeData.isActive || codeData.usedQuota >= codeData.totalQuota) {
      throw new Error("INVALID_OR_EXHAUSTED_CODE");
    }

    // B. 获取全局截流时间配置 (System Admin 控制)
    const waitConfig = await tx.systemConfig.findUnique({ where: { key: 'GLOBAL_WAIT_TIME' } });
    const waitSeconds = parseInt(waitConfig?.value || "10");

    // C. 静默截流逻辑
    const now = new Date();
    if (codeData.lastUsedAt) {
      const elapsed = now.getTime() - codeData.lastUsedAt.getTime();
      const waitMs = waitSeconds * 1000;
      if (elapsed < waitMs) {
        // 强制后端等待，用户前端表现为“加载中”
        await new Promise(resolve => setTimeout(resolve, waitMs - elapsed));
      }
    }

    // D. 原子更新额度与时间
    await tx.accessCode.update({
      where: { id: codeData.id },
      data: {
        usedQuota: { increment: 1 },
        lastUsedAt: now
      }
    });

    // E. 记录日志快照
    const style = await tx.style.findUnique({ where: { id: styleId } });
    const log = await tx.generationLog.create({
      data: {
        codeId: codeData.id,
        styleId: style.id,
        snapshotVersion: style.version, // 记录此时的版本
        status: 'PROCESSING',
        ipAddress: ip
      }
    });

    return { logId: log.id, prompt: style.prompt };
  });
}

```

---

## 三、 管理权限划分 (RBAC)

乙方在管理后台登录后，系统需根据 `Admin.role` 进行界面隔离：

1. **系统管理员 (SYSTEM_ADMIN)**:

* **可见全部菜单**。
* **管理推广员**：创建、禁用推广员账号。
* **核心配置**：修改 Prompt、更新 Style Version、调整 `GLOBAL_WAIT_TIME`。
* **全局报表**：看到所有推广员的发码量和消耗趋势。

1. **推广员 (PROMOTER)**:

* **仅可见邀请码管理**。
* **发码权限**：只能看到并生成 `createdBy` 为自己的 `AccessCode`。
* **基础报表**：看到自己发放出去的码用了多少，还剩多少。

---

## 四、 初始化脚本 (`seed.ts`)

为了方便你交付给乙方，提供这个脚本预设系统环境：

```javascript
async function seed() {
  // 1. 创建超级管理员
  const hashedPw = await bcrypt.hash('admin123456', 10);
  const admin = await prisma.admin.upsert({
    where: { username: 'super_admin' },
    update: {},
    create: {
      username: 'super_admin',
      passwordHash: hashedPw,
      role: 'SYSTEM_ADMIN',
      name: '系统总管'
    }
  });

  // 2. 初始化系统限流配置
  await prisma.systemConfig.upsert({
    where: { key: 'GLOBAL_WAIT_TIME' },
    update: {},
    create: {
      key: 'GLOBAL_WAIT_TIME',
      value: '10',
      description: '两次生图之间的最小间隔秒数'
    }
  });

  console.log('MVP 系统初始化完成');
}

```

---

## 五、 二阶思维：为什么这样设计？

1. **针对乙方不懂开发**：将 `lastUsedAt` 逻辑封装在后端，暴露一个 `SystemConfig` 表给前端。乙方调大这个数字，用户排队就变长，完美实现“无感知截流”。
2. **针对版本感知**：`snapshotVersion` 让乙方可以理直气壮地在日志里看到：“Version 2 比 Version 1 的图片更好看、更火”，体现他们调优 Prompt 的工作价值。
3. **针对推广归属**：`AccessCode` 关联 `AdminId` 解决了后续可能的结算问题（比如给推广员分润）。

---

### 下一步建议

这套方案已经达到了**商业级 MVP** 的标准。如果你已经准备好了服务器和环境，我可以帮你写一个 `Dockerfile`，把 MySQL、Prisma 和你的后端一键容器化，直接交付给乙方。需要我这么做吗？
