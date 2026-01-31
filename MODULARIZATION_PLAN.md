# 拼豆图纸生成器 - 模块化分包方案

## 📋 目录

1. [总体架构](#总体架构)
2. [各包详细说明](#各包详细说明)
3. [依赖关系](#依赖关系)
4. [迁移步骤](#迁移步骤)
5. [Monorepo 配置](#monorepo-配置)
6. [发布策略](#发布策略)

---

## 🏗 总体架构

### Monorepo 结构

```
perler-beads-monorepo/
├── packages/
│   ├── core/                    # @perler-beads/core
│   ├── canvas-utils/            # @perler-beads/canvas-utils
│   ├── ui-components/           # @perler-beads/ui-components
│   ├── hooks/                   # @perler-beads/hooks
│   └── web-app/                 # @perler-beads/web-app
├── package.json                 # Root package.json
├── pnpm-workspace.yaml         # pnpm workspace 配置
├── turbo.json                   # Turborepo 配置（可选）
└── README.md
```

### 包之间的依赖层级

```
Level 0: core (无依赖)
           ↓
Level 1: canvas-utils (依赖 core)
           ↓
Level 2: hooks (依赖 core)
           ↓
Level 3: ui-components (依赖 core, canvas-utils, hooks)
           ↓
Level 4: web-app (依赖所有包)
```

---

## 📦 各包详细说明

### 1. @perler-beads/core

#### 定位
纯算法库，提供图像像素化、色号转换、区域检测等核心功能。

#### 包含文件
```
packages/core/
├── src/
│   ├── index.ts                 # 主入口，导出所有公共 API
│   ├── pixelation.ts           # 像素化算法
│   ├── colorSystem.ts          # 色号系统管理
│   ├── floodFill.ts            # 洪水填充算法
│   ├── colorDistance.ts        # 颜色距离计算
│   ├── types.ts                # 公共类型定义
│   └── data/
│       └── colorSystemMapping.json  # 色号映射数据
├── package.json
├── tsconfig.json
├── README.md
└── tests/                       # 单元测试
    ├── pixelation.test.ts
    ├── colorSystem.test.ts
    └── floodFill.test.ts
```

#### package.json 示例
```json
{
  "name": "@perler-beads/core",
  "version": "1.0.0",
  "description": "Core algorithms for perler beads image processing",
  "main": "./dist/index.js",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "require": "./dist/index.js",
      "import": "./dist/index.mjs",
      "types": "./dist/index.d.ts"
    },
    "./data": {
      "require": "./dist/data/colorSystemMapping.json",
      "import": "./dist/data/colorSystemMapping.json"
    }
  },
  "files": [
    "dist",
    "README.md"
  ],
  "scripts": {
    "build": "tsup src/index.ts --format cjs,esm --dts",
    "test": "vitest",
    "lint": "eslint src"
  },
  "keywords": [
    "perler-beads",
    "pixelation",
    "image-processing",
    "color-mapping"
  ],
  "author": "Zippland",
  "license": "Apache-2.0",
  "devDependencies": {
    "tsup": "^8.0.0",
    "typescript": "^5.0.0",
    "vitest": "^1.0.0"
  }
}
```

#### 公共 API 设计
```typescript
// src/index.ts
export * from './types';
export * from './pixelation';
export * from './colorSystem';
export * from './floodFill';
export * from './colorDistance';

// 导出数据
export { default as colorSystemMapping } from './data/colorSystemMapping.json';
```

#### 使用示例
```typescript
import {
  calculatePixelGrid,
  PixelationMode,
  convertPaletteToColorSystem,
  ColorSystem,
  getConnectedRegion
} from '@perler-beads/core';

// 像素化图像
const pixels = calculatePixelGrid(ctx, width, height, N, M, palette, PixelationMode.Dominant);

// 转换色号系统
const palette = convertPaletteToColorSystem(originalPalette, 'COCO');

// 获取连通区域
const region = getConnectedRegion(pixels, 0, 0, '#FF0000');
```

---

### 2. @perler-beads/canvas-utils

#### 定位
Canvas 操作工具库，提供图像导出、绘制辅助等功能。

#### 包含文件
```
packages/canvas-utils/
├── src/
│   ├── index.ts
│   ├── imageDownloader.ts      # 图像下载
│   ├── canvasRenderer.ts       # Canvas 渲染工具
│   ├── imageLoader.ts          # 图像加载工具
│   ├── csvExport.ts            # CSV 导出
│   └── types.ts
├── package.json
├── tsconfig.json
└── README.md
```

#### package.json 示例
```json
{
  "name": "@perler-beads/canvas-utils",
  "version": "1.0.0",
  "description": "Canvas utilities for perler beads image processing",
  "main": "./dist/index.js",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",
  "peerDependencies": {
    "@perler-beads/core": "^1.0.0"
  },
  "devDependencies": {
    "@perler-beads/core": "workspace:*",
    "tsup": "^8.0.0",
    "typescript": "^5.0.0"
  }
}
```

#### 公共 API 设计
```typescript
// src/index.ts
export * from './imageDownloader';
export * from './canvasRenderer';
export * from './imageLoader';
export * from './csvExport';
export * from './types';
```

---

### 3. @perler-beads/hooks

#### 定位
React Hooks 库，提供可复用的状态管理逻辑。

#### 包含文件
```
packages/hooks/
├── src/
│   ├── index.ts
│   ├── usePixelEditing.ts      # 像素编辑逻辑
│   ├── useColorPalette.ts      # 调色板管理
│   ├── useFocusMode.ts         # 专心模式状态
│   ├── useLocalStorage.ts      # LocalStorage 封装
│   └── types.ts
├── package.json
├── tsconfig.json
└── README.md
```

#### package.json 示例
```json
{
  "name": "@perler-beads/hooks",
  "version": "1.0.0",
  "description": "React hooks for perler beads applications",
  "main": "./dist/index.js",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",
  "peerDependencies": {
    "react": "^18.0.0 || ^19.0.0",
    "@perler-beads/core": "^1.0.0"
  },
  "devDependencies": {
    "@perler-beads/core": "workspace:*",
    "react": "^19.0.0",
    "tsup": "^8.0.0",
    "typescript": "^5.0.0"
  }
}
```

#### Hook 示例
```typescript
// usePixelEditing.ts
import { useState, useCallback } from 'react';
import { MappedPixel } from '@perler-beads/core';

export function usePixelEditing(initialData: MappedPixel[][]) {
  const [pixelData, setPixelData] = useState(initialData);
  const [history, setHistory] = useState<MappedPixel[][][]>([initialData]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const updatePixel = useCallback((row: number, col: number, color: string) => {
    // 实现逻辑...
  }, [pixelData]);

  const undo = useCallback(() => {
    // 撤销逻辑...
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    // 重做逻辑...
  }, [history, historyIndex]);

  return { pixelData, updatePixel, undo, redo };
}
```

---

### 4. @perler-beads/ui-components

#### 定位
React UI 组件库，提供可复用的界面组件。

#### 包含文件
```
packages/ui-components/
├── src/
│   ├── index.ts
│   ├── components/
│   │   ├── Canvas/
│   │   │   ├── PixelatedPreviewCanvas.tsx
│   │   │   ├── FocusCanvas.tsx
│   │   │   └── index.ts
│   │   ├── ColorPalette/
│   │   │   ├── FloatingColorPalette.tsx
│   │   │   ├── ColorPanel.tsx
│   │   │   ├── CustomPaletteEditor.tsx
│   │   │   └── index.ts
│   │   ├── Tools/
│   │   │   ├── FloatingToolbar.tsx
│   │   │   ├── MagnifierTool.tsx
│   │   │   ├── MagnifierSelectionOverlay.tsx
│   │   │   └── index.ts
│   │   ├── Modals/
│   │   │   ├── DownloadSettingsModal.tsx
│   │   │   ├── DonationModal.tsx
│   │   │   └── index.ts
│   │   ├── Progress/
│   │   │   ├── ProgressBar.tsx
│   │   │   ├── ColorStatusBar.tsx
│   │   │   └── index.ts
│   │   ├── Animation/
│   │   │   ├── CelebrationAnimation.tsx
│   │   │   └── index.ts
│   │   └── Common/
│   │       ├── GridTooltip.tsx
│   │       ├── SettingsPanel.tsx
│   │       ├── ToolBar.tsx
│   │       └── index.ts
│   └── styles/
│       └── globals.css
├── package.json
├── tsconfig.json
├── tailwind.config.js
└── README.md
```

#### package.json 示例
```json
{
  "name": "@perler-beads/ui-components",
  "version": "1.0.0",
  "description": "React UI components for perler beads applications",
  "main": "./dist/index.js",
  "module": "./dist/index.mjs",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "require": "./dist/index.js",
      "import": "./dist/index.mjs",
      "types": "./dist/index.d.ts"
    },
    "./styles": "./dist/styles/globals.css"
  },
  "peerDependencies": {
    "react": "^18.0.0 || ^19.0.0",
    "react-dom": "^18.0.0 || ^19.0.0",
    "@perler-beads/core": "^1.0.0",
    "@perler-beads/canvas-utils": "^1.0.0",
    "@perler-beads/hooks": "^1.0.0"
  },
  "devDependencies": {
    "@perler-beads/core": "workspace:*",
    "@perler-beads/canvas-utils": "workspace:*",
    "@perler-beads/hooks": "workspace:*",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "tailwindcss": "^4.0.0",
    "tsup": "^8.0.0",
    "typescript": "^5.0.0"
  }
}
```

#### 组件导出示例
```typescript
// src/index.ts
export * from './components/Canvas';
export * from './components/ColorPalette';
export * from './components/Tools';
export * from './components/Modals';
export * from './components/Progress';
export * from './components/Animation';
export * from './components/Common';
```

---

### 5. @perler-beads/web-app

#### 定位
完整的 Next.js Web 应用，集成所有功能包。

#### 包含文件
```
packages/web-app/
├── src/
│   └── app/
│       ├── page.tsx            # 主页面
│       ├── focus/
│       │   └── page.tsx        # 专心拼豆页面
│       ├── layout.tsx
│       └── globals.css
├── public/
├── package.json
├── next.config.ts
├── tsconfig.json
└── README.md
```

#### package.json 示例
```json
{
  "name": "@perler-beads/web-app",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "@perler-beads/core": "workspace:*",
    "@perler-beads/canvas-utils": "workspace:*",
    "@perler-beads/hooks": "workspace:*",
    "@perler-beads/ui-components": "workspace:*",
    "next": "15.3.6",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "next-pwa": "^5.6.0",
    "@vercel/analytics": "^1.5.0"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "^4",
    "@types/node": "^20",
    "@types/react": "^19",
    "@types/react-dom": "^19",
    "eslint": "^9",
    "eslint-config-next": "15.3.6",
    "tailwindcss": "^4",
    "typescript": "^5"
  }
}
```

---

## 🔗 依赖关系

### 依赖图
```mermaid
graph TD
    A[core] --> B[canvas-utils]
    A --> C[hooks]
    A --> D[ui-components]
    B --> D
    C --> D
    D --> E[web-app]
    A --> E
```

### 版本管理策略

**内部包依赖**: 使用 `workspace:*` 协议
```json
{
  "dependencies": {
    "@perler-beads/core": "workspace:*"
  }
}
```

**发布时**: 自动替换为实际版本号
```json
{
  "dependencies": {
    "@perler-beads/core": "^1.0.0"
  }
}
```

---

## 🚀 迁移步骤

### 阶段 1: 准备工作

**1. 创建 Monorepo 结构**
```bash
mkdir perler-beads-monorepo
cd perler-beads-monorepo
mkdir -p packages/{core,canvas-utils,hooks,ui-components,web-app}
```

**2. 初始化根目录**
```bash
npm init -y
```

**3. 配置 pnpm workspace**
```yaml
# pnpm-workspace.yaml
packages:
  - 'packages/*'
```

**4. 根 package.json 配置**
```json
{
  "name": "perler-beads-monorepo",
  "private": true,
  "scripts": {
    "build": "pnpm -r build",
    "dev": "pnpm -r --parallel dev",
    "lint": "pnpm -r lint",
    "test": "pnpm -r test",
    "clean": "pnpm -r clean"
  },
  "devDependencies": {
    "typescript": "^5.0.0",
    "eslint": "^9.0.0"
  }
}
```

### 阶段 2: 迁移 @perler-beads/core

**1. 提取核心算法文件**
```bash
# 从原项目复制
cp src/utils/pixelation.ts packages/core/src/
cp src/utils/colorSystemUtils.ts packages/core/src/colorSystem.ts
cp src/utils/floodFillUtils.ts packages/core/src/floodFill.ts
cp src/app/colorSystemMapping.json packages/core/src/data/
```

**2. 重构导出**
```typescript
// packages/core/src/index.ts
export * from './pixelation';
export * from './colorSystem';
export * from './floodFill';
export * from './types';
```

**3. 配置构建**
```bash
cd packages/core
pnpm add -D tsup typescript
```

```javascript
// tsup.config.ts
import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
});
```

**4. 测试构建**
```bash
pnpm build
```

### 阶段 3: 迁移 @perler-beads/canvas-utils

**1. 提取 Canvas 相关文件**
```bash
cp src/utils/imageDownloader.ts packages/canvas-utils/src/
cp src/utils/canvasUtils.ts packages/canvas-utils/src/
```

**2. 更新导入路径**
```typescript
// 从
import { MappedPixel } from '../utils/pixelation';

// 改为
import { MappedPixel } from '@perler-beads/core';
```

**3. 添加依赖**
```bash
cd packages/canvas-utils
pnpm add @perler-beads/core@workspace:*
```

### 阶段 4: 迁移 @perler-beads/hooks

**1. 提取自定义 Hooks**
```bash
cp src/hooks/* packages/hooks/src/
```

**2. 重构为独立 Hooks**
```typescript
// packages/hooks/src/usePixelEditing.ts
import { useState, useCallback } from 'react';
import { MappedPixel } from '@perler-beads/core';

export function usePixelEditing(/* ... */) {
  // Hook 实现
}
```

### 阶段 5: 迁移 @perler-beads/ui-components

**1. 提取所有组件**
```bash
cp -r src/components/* packages/ui-components/src/components/
```

**2. 更新所有导入**
```typescript
// 更新组件内的导入
import { calculatePixelGrid } from '@perler-beads/core';
import { downloadImage } from '@perler-beads/canvas-utils';
import { usePixelEditing } from '@perler-beads/hooks';
```

**3. 配置 Tailwind**
```bash
cd packages/ui-components
pnpm add -D tailwindcss @tailwindcss/postcss
```

### 阶段 6: 迁移 @perler-beads/web-app

**1. 复制 Next.js 应用**
```bash
cp -r src/app packages/web-app/src/
cp -r public packages/web-app/
cp next.config.ts packages/web-app/
```

**2. 更新所有导入**
```typescript
// src/app/page.tsx
import {
  calculatePixelGrid,
  PixelationMode
} from '@perler-beads/core';

import { downloadImage } from '@perler-beads/canvas-utils';

import { usePixelEditing } from '@perler-beads/hooks';

import {
  PixelatedPreviewCanvas,
  FloatingColorPalette,
  FloatingToolbar
} from '@perler-beads/ui-components';
```

**3. 添加所有依赖**
```bash
cd packages/web-app
pnpm add @perler-beads/core@workspace:*
pnpm add @perler-beads/canvas-utils@workspace:*
pnpm add @perler-beads/hooks@workspace:*
pnpm add @perler-beads/ui-components@workspace:*
```

### 阶段 7: 验证与测试

**1. 构建所有包**
```bash
# 在根目录
pnpm build
```

**2. 启动开发服务器**
```bash
cd packages/web-app
pnpm dev
```

**3. 测试所有功能**
- [ ] 图片上传与像素化
- [ ] 颜色排除与重映射
- [ ] 手动编辑模式
- [ ] 放大镜工具
- [ ] 图纸下载
- [ ] 专心拼豆模式

---

## ⚙️ Monorepo 配置

### Turborepo 配置（可选）

```bash
pnpm add -D turbo
```

```json
// turbo.json
{
  "$schema": "https://turbo.build/schema.json",
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    },
    "lint": {
      "outputs": []
    },
    "test": {
      "dependsOn": ["build"],
      "outputs": []
    }
  }
}
```

### 根 tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  }
}
```

### ESLint 配置

```javascript
// .eslintrc.js
module.exports = {
  root: true,
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
  ],
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  parserOptions: {
    ecmaVersion: 2020,
    sourceType: 'module',
  },
};
```

---

## 📤 发布策略

### 版本管理

使用 **Changesets** 管理版本和发布：

```bash
pnpm add -D @changesets/cli
pnpm changeset init
```

### 发布流程

**1. 创建 Changeset**
```bash
pnpm changeset
```

**2. 版本升级**
```bash
pnpm changeset version
```

**3. 发布到 npm**
```bash
pnpm changeset publish
```

### 发布顺序

```
core → canvas-utils → hooks → ui-components → web-app
```

### 自动化发布（GitHub Actions）

```yaml
# .github/workflows/publish.yml
name: Publish Packages

on:
  push:
    branches:
      - main

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
        with:
          version: 8
      - uses: actions/setup-node@v3
        with:
          node-version: 20
          cache: 'pnpm'

      - run: pnpm install
      - run: pnpm build
      - run: pnpm test

      - name: Create Release Pull Request or Publish
        uses: changesets/action@v1
        with:
          publish: pnpm changeset publish
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          NPM_TOKEN: ${{ secrets.NPM_TOKEN }}
```

---

## 📊 迁移检查清单

### 准备阶段
- [ ] 创建 Monorepo 目录结构
- [ ] 配置 pnpm workspace
- [ ] 初始化各个包的 package.json
- [ ] 配置 TypeScript 和 ESLint

### 代码迁移
- [ ] 迁移 @perler-beads/core
  - [ ] 像素化算法
  - [ ] 色号系统
  - [ ] 洪水填充
  - [ ] 类型定义
- [ ] 迁移 @perler-beads/canvas-utils
  - [ ] 图像下载
  - [ ] Canvas 工具
- [ ] 迁移 @perler-beads/hooks
  - [ ] 像素编辑 Hook
  - [ ] 调色板 Hook
  - [ ] 专心模式 Hook
- [ ] 迁移 @perler-beads/ui-components
  - [ ] Canvas 组件
  - [ ] 调色板组件
  - [ ] 工具组件
  - [ ] 弹窗组件
  - [ ] 进度组件
- [ ] 迁移 @perler-beads/web-app
  - [ ] 主页面
  - [ ] 专心模式页面
  - [ ] 布局和配置

### 测试验证
- [ ] 所有包构建成功
- [ ] 类型检查通过
- [ ] 单元测试通过（如有）
- [ ] Web 应用功能正常
- [ ] 跨包导入正常工作

### 文档与发布
- [ ] 编写各包的 README
- [ ] 编写 API 文档
- [ ] 配置 Changesets
- [ ] 配置 CI/CD
- [ ] 首次发布测试

---

## 🎯 预期收益

### 开发体验
- ✅ 更好的代码组织
- ✅ 更清晰的依赖关系
- ✅ 更快的增量构建
- ✅ 更容易的测试

### 维护性
- ✅ 独立的版本管理
- ✅ 更小的发布范围
- ✅ 更容易的 Bug 追踪
- ✅ 更好的向后兼容

### 复用性
- ✅ 核心算法可独立使用
- ✅ UI 组件可在其他项目复用
- ✅ Hooks 可共享给社区
- ✅ 降低新项目的启动成本

### 社区贡献
- ✅ 更容易贡献代码
- ✅ 更清晰的贡献指南
- ✅ 更小的 PR 范围
- ✅ 更快的审查速度

---

## 🔧 常见问题

### Q1: 为什么选择 pnpm workspace？

**A**: pnpm 提供了高效的磁盘空间利用、快速的安装速度，以及原生的 Monorepo 支持。相比 npm/yarn，pnpm 在大型项目中性能更优。

### Q2: 是否需要 Turborepo？

**A**: 对于中小型 Monorepo，pnpm workspace 已经足够。如果包数量超过 10 个，或需要更高级的缓存和并行构建，可以考虑 Turborepo。

### Q3: 如何处理共享的 TypeScript 配置？

**A**: 在根目录创建 `tsconfig.base.json`，各包通过 `extends` 继承：
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "./dist"
  }
}
```

### Q4: 如何处理共享的开发依赖？

**A**: 安装到根目录：
```bash
pnpm add -Dw typescript eslint prettier
```

### Q5: 如何调试跨包的代码？

**A**: 使用 Source Maps：
```json
{
  "compilerOptions": {
    "sourceMap": true,
    "declarationMap": true
  }
}
```

---

## 📚 参考资源

- [pnpm Workspace 文档](https://pnpm.io/workspaces)
- [Turborepo 文档](https://turbo.build/repo/docs)
- [Changesets 文档](https://github.com/changesets/changesets)
- [tsup 文档](https://tsup.egoist.dev/)
- [Monorepo 最佳实践](https://monorepo.tools/)

---

**文档版本**: 1.0
**生成日期**: 2026-01-31
**维护者**: Zippland
