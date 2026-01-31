# 拼豆图纸生成器项目文档

## 📋 项目概述

**项目名称**: 拼豆底稿生成器 (Perler Beads Generator)
**版本**: 0.1.0
**许可证**: Apache 2.0
**在线地址**: <https://perlerbeads.zippland.com>

### 项目简介

这是一个基于 Next.js 的 Web 应用，专为拼豆爱好者设计，提供从图像处理、像素画编辑到拼豆制作指导的一站式解决方案。项目采用先进的图像处理算法，支持多种色号体系，并提供游戏化的拼豆制作体验。

### 核心特性

1. **智能图像转换**: 将任意图片转换为适合拼豆制作的像素画
2. **多色号体系**: 支持 MARD、COCO、漫漫、盼盼、咪小窝 5 个色号系统
3. **手动编辑模式**: 提供画笔、填充、橡皮擦等专业编辑工具
4. **专心拼豆模式**: 游戏化的制作指导系统，支持进度跟踪
5. **自定义色板**: 用户可自定义拼豆颜色集合
6. **智能下载**: 支持高质量图纸和统计信息导出
7. **PWA 支持**: 可作为渐进式 Web 应用安装使用

---

## 🛠 技术栈

### 前端框架

- **Next.js 15.3.6**: React 框架，提供服务端渲染和路由功能
- **React 19.0.0**: 用户界面库
- **TypeScript 5**: 类型安全的 JavaScript 超集

### 样式

- **Tailwind CSS 4**: 实用优先的 CSS 框架
- **PostCSS**: CSS 预处理器

### 功能增强

- **next-pwa 5.6.0**: PWA 支持
- **@vercel/analytics**: 网站分析

### 开发工具

- **ESLint**: 代码质量检查
- **Sharp**: 图像处理（用于图标生成）

---

## 🏗 项目架构

### 目录结构

```
perler-beads/
├── public/                      # 静态资源
│   ├── manifest.json           # PWA 配置文件
│   ├── icon-*.png             # 应用图标
│   ├── donation-qr.jpg        # 打赏二维码
│   └── website_qrcode.png     # 网站二维码
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── page.tsx           # 主页面（图像处理与编辑）
│   │   ├── focus/             # 专心拼豆模式
│   │   │   └── page.tsx       # 专心拼豆页面
│   │   ├── layout.tsx         # 应用布局
│   │   ├── globals.css        # 全局样式
│   │   └── colorSystemMapping.json  # 色号映射数据
│   ├── components/             # React 组件
│   │   ├── PixelatedPreviewCanvas.tsx    # 像素画预览画布
│   │   ├── FocusCanvas.tsx               # 专心模式画布
│   │   ├── FloatingColorPalette.tsx      # 悬浮调色盘
│   │   ├── FloatingToolbar.tsx           # 悬浮工具栏
│   │   ├── CustomPaletteEditor.tsx       # 自定义色板编辑器
│   │   ├── MagnifierTool.tsx             # 放大镜工具
│   │   ├── DownloadSettingsModal.tsx     # 下载设置弹窗
│   │   ├── DonationModal.tsx             # 打赏弹窗
│   │   ├── ColorPanel.tsx                # 颜色面板
│   │   ├── ProgressBar.tsx               # 进度条
│   │   ├── CelebrationAnimation.tsx      # 庆祝动画
│   │   └── ...其他UI组件
│   ├── utils/                  # 工具函数
│   │   ├── pixelation.ts      # 像素化核心算法
│   │   ├── colorSystemUtils.ts # 色号系统工具
│   │   ├── floodFillUtils.ts   # 洪水填充算法
│   │   ├── imageDownloader.ts  # 图像下载工具
│   │   ├── canvasUtils.ts      # Canvas 工具函数
│   │   ├── pixelEditingUtils.ts # 像素编辑工具
│   │   └── localStorageUtils.ts # 本地存储工具
│   ├── hooks/                  # 自定义 React Hooks
│   │   ├── useManualEditingState.ts
│   │   └── usePixelEditingOperations.ts
│   └── types/                  # TypeScript 类型定义
│       └── downloadTypes.ts
├── scripts/                    # 脚本文件
│   ├── generate-icons.js      # 生成 PWA 图标
│   └── generate-cert.js       # 生成 HTTPS 证书
├── package.json
├── tsconfig.json
├── next.config.ts
└── README.md
```

### 核心模块关系图

```
┌─────────────────────────────────────────────────┐
│                  主页面 (/)                      │
│            src/app/page.tsx                      │
│  ┌─────────────────────────────────────────┐   │
│  │  1. 图像上传与处理                       │   │
│  │  2. 像素化参数调整                       │   │
│  │  3. 色板选择与自定义                     │   │
│  │  4. 手动编辑模式                         │   │
│  │  5. 颜色排除与重映射                     │   │
│  │  6. 图纸下载                             │   │
│  └─────────────────────────────────────────┘   │
└─────────────────────────────────────────────────┘
                    ↓ (进入专心模式)
┌─────────────────────────────────────────────────┐
│              专心拼豆页面 (/focus)               │
│          src/app/focus/page.tsx                  │
│  ┌─────────────────────────────────────────┐   │
│  │  1. 颜色选择与进度跟踪                   │   │
│  │  2. 智能区域推荐                         │   │
│  │  3. 游戏化完成反馈                       │   │
│  │  4. 计时与成就系统                       │   │
│  └─────────────────────────────────────────┘   │
└─────────────────────────────────────────────────┘

         共享基础设施
┌──────────────────────────────────┐
│  colorSystemMapping.json         │  色号映射数据
│  utils/colorSystemUtils.ts       │  色号转换工具
│  utils/pixelation.ts             │  像素化算法
│  utils/floodFillUtils.ts         │  区域检测算法
│  utils/localStorageUtils.ts      │  数据持久化
└──────────────────────────────────┘
```

---

## 🎯 核心功能模块详解

### 1. 图像像素化模块

**文件**: `src/utils/pixelation.ts`

#### 核心类型定义

```typescript
// 像素化模式
export enum PixelationMode {
  Dominant = 'dominant',  // 卡通模式：选择主导色
  Average = 'average',    // 真实模式：使用平均色
}

// RGB 颜色
export interface RgbColor {
  r: number; g: number; b: number;
}

// 调色板颜色
export interface PaletteColor {
  key: string;    // 色号键（hex值）
  hex: string;    // 十六进制颜色
  rgb: RgbColor;  // RGB 值
}

// 映射后的像素
export interface MappedPixel {
  key: string;        // 色号键
  color: string;      // 颜色值
  isExternal?: boolean;  // 是否为外部背景
}
```

#### 核心算法

**1. 单元格代表色计算** (`calculateCellRepresentativeColor`)

- **卡通模式 (Dominant)**: 统计每个像素颜色出现次数，选择频率最高的颜色
- **真实模式 (Average)**: 计算所有像素的平均 RGB 值
- 忽略透明像素（alpha < 128）

**2. 像素网格计算** (`calculatePixelGrid`)

```typescript
export function calculatePixelGrid(
  originalCtx: CanvasRenderingContext2D,
  imgWidth: number,
  imgHeight: number,
  N: number,  // 横向格子数
  M: number,  // 纵向格子数
  palette: PaletteColor[],
  mode: PixelationMode,
  t1FallbackColor: PaletteColor
): MappedPixel[][]
```

**流程**:

1. 将图像分割为 N×M 网格
2. 对每个单元格计算代表色
3. 使用欧氏距离找到最接近的调色板颜色
4. 返回映射后的像素数据

**3. 颜色距离计算** (`colorDistance`)

```typescript
export function colorDistance(rgb1: RgbColor, rgb2: RgbColor): number {
  const dr = rgb1.r - rgb2.r;
  const dg = rgb1.g - rgb2.g;
  const db = rgb1.b - rgb2.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}
```

使用欧氏距离在 RGB 空间中计算颜色相似度。

---

### 2. 色号系统模块

**文件**: `src/utils/colorSystemUtils.ts`

#### 设计理念

- 统一使用 **hex 值**作为颜色的唯一标识
- 支持 5 个色号体系的动态切换
- 提供双向映射：hex ↔ 色号

#### 核心功能

**1. 色号系统定义**

```typescript
export type ColorSystem = 'MARD' | 'COCO' | '漫漫' | '盼盼' | '咪小窝';
```

**2. 调色板转换** (`convertPaletteToColorSystem`)

将色板从一个色号体系转换到另一个：

```typescript
export function convertPaletteToColorSystem(
  palette: PaletteColor[],
  colorSystem: ColorSystem
): PaletteColor[]
```

**3. 色号查询** (`getColorKeyByHex`)

通过 hex 值获取指定色号系统的色号：

```typescript
export function getColorKeyByHex(
  hexValue: string,
  colorSystem: ColorSystem
): string
```

**4. 颜色排序** (`sortColorsByHue`)

按色相、明度、饱和度对颜色进行排序，使相似颜色聚集：

```typescript
export function sortColorsByHue<T extends { color: string }>(
  colors: T[]
): T[]
```

#### 数据结构

`colorSystemMapping.json` 结构：

```json
{
  "#FFFFFF": {
    "MARD": "H1",
    "COCO": "C01",
    "漫漫": "MM001",
    "盼盼": "PP001",
    "咪小窝": "M001"
  },
  // ... 291 种颜色
}
```

---

### 3. 区域检测与填充模块

**文件**: `src/utils/floodFillUtils.ts`

#### 核心算法

**1. 洪水填充** (`getConnectedRegion`)

使用非递归栈实现的洪水填充算法，查找连通区域：

```typescript
export function getConnectedRegion(
  mappedPixelData: MappedPixel[][],
  startRow: number,
  startCol: number,
  targetColor: string
): { row: number; col: number }[]
```

**特点**:

- 非递归实现，避免栈溢出
- 自动忽略外部背景区域
- 四向连通检测（上下左右）

**2. 获取所有连通区域** (`getAllConnectedRegions`)

遍历整个网格，找出所有同颜色的连通区域：

```typescript
export function getAllConnectedRegions(
  mappedPixelData: MappedPixel[][],
  targetColor: string
): { row: number; col: number }[][]
```

**应用场景**:

- 专心拼豆模式的区域推荐
- 颜色替换时的批量操作
- 进度统计与显示

**3. 区域排序工具**

- `sortRegionsByDistance`: 按距离参考点的远近排序（曼哈顿距离）
- `sortRegionsBySize`: 按区域大小排序
- `getRegionCenter`: 计算区域中心点

---

### 4. 图像下载与导出模块

**文件**: `src/utils/imageDownloader.ts`

#### 功能概览

**1. PNG 图纸下载** (`downloadImage`)

生成高质量的 PNG 图纸，包含：

- 现代化的标题栏（Logo、品牌名、二维码）
- 四边坐标轴标注
- 可选的网格分割线
- 每个单元格的色号标注
- 颜色统计信息
- 多重水印保护

**关键特性**:

- 自适应尺寸：根据图纸大小动态调整字体和间距
- 响应式布局：统计信息支持 1-4 列自动布局
- 高清输出：默认单元格 30px，确保打印清晰

**2. CSV 数据导出** (`exportCsvData`)

导出纯色号数据，格式：

```csv
#FF0000,#00FF00,#0000FF,...
#FF0000,#00FF00,TRANSPARENT,...
...
```

**3. CSV 数据导入** (`importCsvData`)

支持从 CSV 文件恢复像素数据，实现数据持久化。

#### 下载流程

```typescript
1. 创建临时 Canvas
2. 绘制标题栏（品牌、Logo、二维码）
3. 绘制坐标轴
4. 绘制像素网格（填充颜色 + 色号文字）
5. 绘制分割线（可选）
6. 绘制统计信息（可选）
7. 添加水印
8. 转换为 PNG 并下载
```

---

### 5. 画布交互模块

**文件**: `src/components/PixelatedPreviewCanvas.tsx`

#### 交互设计

**1. 鼠标交互**

- `MouseMove`: 悬停显示色号提示
- `MouseLeave`: 隐藏提示
- `Click`: 手动模式下执行上色，预览模式下切换提示

**2. 触摸交互**

- `TouchStart`: 记录起始位置，预览模式下显示提示
- `TouchMove`: 检测拖动，超过阈值则隐藏提示
- `TouchEnd`: 手动模式下执行上色

**3. 模式切换**

- **预览模式**: 只读，显示色号信息
- **手动编辑模式**: 可编辑，支持画笔上色

#### 渲染优化

**暗黑模式适配**:

```typescript
const isDarkMode = document.documentElement.classList.contains('dark');
const externalBackgroundColor = isDarkMode ? '#374151' : '#F3F4F6';
const gridLineColor = isDarkMode ? '#4B5563' : '#DDDDDD';
```

**颜色高亮**:

```typescript
if (isHighlighting && highlightColorKey) {
  if (cellData.color !== highlightColorKey) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'; // 非目标颜色变暗
    ctx.fillRect(drawX, drawY, cellWidthOutput, cellHeightOutput);
  }
}
```

---

### 6. 专心拼豆模式

**文件**: `src/app/focus/page.tsx`

#### 状态管理

```typescript
interface FocusModeState {
  // 当前状态
  currentColor: string;
  selectedCell: { row: number; col: number } | null;

  // 画布状态
  canvasScale: number;
  canvasOffset: { x: number; y: number };

  // 进度状态
  completedCells: Set<string>;
  colorProgress: Record<string, { completed: number; total: number }>;

  // 引导模式
  recommendedRegion: { row: number; col: number }[] | null;
  guidanceMode: 'nearest' | 'largest' | 'edge-first';

  // 计时器
  startTime: number;
  totalElapsedTime: number;
  isPaused: boolean;

  // 显示设置
  gridSectionInterval: number;
  showSectionLines: boolean;
  enableCelebration: boolean;
}
```

#### 智能引导系统

**三种引导模式**:

1. **最近优先** (`nearest`): 推荐离当前位置最近的区域
2. **大块优先** (`largest`): 推荐面积最大的区域
3. **边缘优先** (`edge-first`): 从外围向内部推荐

**引导流程**:

```typescript
1. 获取当前颜色的所有连通区域
2. 筛选未完成的区域
3. 根据引导模式排序
4. 推荐第一个区域
5. 计算区域中心用于视口定位
```

#### 进度跟踪

- **颜色维度**: 每种颜色的完成数/总数
- **总体维度**: 所有格子的完成百分比
- **时间维度**: 制作总耗时，支持暂停

#### 游戏化元素

- **完成动画**: 庆祝效果（烟花、五彩纸屑）
- **进度条**: 实时更新的视觉反馈
- **成就提示**: 里程碑达成提示

---

## 🔄 数据流分析

### 主页面数据流

```
用户上传图片
    ↓
加载图片到 Canvas
    ↓
应用像素化算法 (pixelation.ts)
    ↓
生成 MappedPixel[][] 网格
    ↓
应用颜色合并算法
    ↓
背景移除 (洪水填充)
    ↓
显示预览 (PixelatedPreviewCanvas)
    ↓
用户调整参数 / 手动编辑
    ↓
更新 MappedPixel[][] 网格
    ↓
下载图纸 / 进入专心模式
```

### 专心模式数据流

```
从 localStorage 加载数据
    ↓
初始化 FocusModeState
    ↓
计算颜色进度
    ↓
用户选择颜色
    ↓
计算推荐区域 (floodFillUtils)
    ↓
用户点击完成格子
    ↓
更新 completedCells Set
    ↓
更新颜色进度
    ↓
检查是否完成该颜色
    ↓
触发庆祝动画（可选）
    ↓
继续下一个颜色
```

### 色号系统数据流

```
colorSystemMapping.json (291种颜色 × 5个系统)
    ↓
用户选择色号系统
    ↓
convertPaletteToColorSystem()
    ↓
更新 activeBeadPalette
    ↓
重新渲染画布（显示新色号）
    ↓
下载时使用选定的色号系统
```

---

## 🧩 关键组件分析

### 1. 主页面组件 (src/app/page.tsx)

**状态管理**（主要状态）:

```typescript
- originalImageSrc: 原始图片
- granularity: 横向格子数（粒度）
- similarityThreshold: 颜色合并阈值
- pixelationMode: 像素化模式（主导色/平均色）
- selectedColorSystem: 当前色号系统
- activeBeadPalette: 当前可用调色板
- excludedColorKeys: 被排除的颜色集合
- mappedPixelData: 像素网格数据
- colorCounts: 颜色统计
- isManualColoringMode: 是否为手动编辑模式
- customPaletteSelections: 自定义色板选择
```

**核心功能函数**:

1. **图像处理** (`processUploadedImage`)
   - 加载图片到 Canvas
   - 调用 `calculatePixelGrid` 生成初始网格
   - 应用颜色合并算法
   - 执行背景移除
   - 更新状态

2. **颜色排除** (`handleExcludeColor`)
   - 从 activeBeadPalette 移除颜色
   - 重新映射使用该颜色的格子
   - 更新颜色统计

3. **手动编辑** (`handleCanvasInteraction`)
   - 计算点击位置对应的格子
   - 应用选中的颜色
   - 更新网格数据和统计

### 2. 悬浮调色盘 (FloatingColorPalette.tsx)

**特性**:

- 可拖拽定位
- 支持颜色搜索
- 按色相排序
- 显示使用统计
- 橡皮擦工具

**交互逻辑**:

```typescript
1. 用户点击颜色
2. 设置为当前选中颜色
3. 高亮显示该颜色（0.3秒）
4. 返回主页面继续编辑
```

### 3. 放大镜工具 (MagnifierTool.tsx)

**功能**:

- 区域选择（拖动选择矩形）
- 放大显示（独立 Canvas）
- 像素级编辑
- 实时同步主画布

**实现原理**:

```typescript
1. 用户在主画布选择区域（MagnifierSelectionOverlay）
2. 创建放大 Canvas（cellSize × 放大倍数）
3. 渲染选中区域的像素
4. 监听放大 Canvas 的点击事件
5. 计算实际网格坐标
6. 更新 mappedPixelData
7. 同步到主画布
```

### 4. 专心画布 (FocusCanvas.tsx)

**渲染逻辑**:

```typescript
for 每个格子:
  if 不是当前颜色:
    转换为灰度显示
  if 已完成 && 是当前颜色:
    添加绿色半透明遮罩
    绘制勾选图标
  if 属于推荐区域:
    添加脉动高亮效果
```

**手势支持**:

- 双指捏合缩放
- 单指拖拽平移
- 点击标记完成

---

## 📊 性能优化策略

### 1. Canvas 优化

- **虚拟化渲染**: 仅渲染可见区域（大网格场景）
- **局部刷新**: 仅重绘变化的单元格
- **离屏 Canvas**: 使用缓存 Canvas 减少重复绘制
- **防抖处理**: 参数调整时延迟重新计算

### 2. 状态管理优化

- **useMemo**: 缓存计算结果（如 currentGridColors）
- **useCallback**: 避免函数重新创建
- **Set 数据结构**: completedCells 使用 Set 提高查询效率

### 3. 图像处理优化

- **单次 getImageData**: 一次性获取完整图像数据，避免多次调用
- **整数运算**: 坐标计算使用整数，避免浮点运算
- **提前退出**: 颜色距离为 0 时立即返回

---

## 📦 分包建议

基于代码分析，建议将项目分为以下几个独立包：

### 1. **@perler-beads/core** - 核心算法库

**包含**:

- `utils/pixelation.ts` - 像素化算法
- `utils/colorSystemUtils.ts` - 色号系统
- `utils/floodFillUtils.ts` - 区域检测
- `colorSystemMapping.json` - 色号数据

**特点**:

- 纯函数，无 UI 依赖
- 可在 Node.js 和浏览器环境运行
- 适合作为独立 npm 包发布

**用途**:

- 其他拼豆工具可复用
- 命令行工具开发
- 服务端图像处理

### 2. **@perler-beads/canvas-utils** - Canvas 工具库

**包含**:

- `utils/canvasUtils.ts` - Canvas 辅助函数
- `utils/imageDownloader.ts` - 图像导出
- 绘制相关的纯函数

**特点**:

- 依赖浏览器 Canvas API
- 与 React 解耦
- 可用于其他 Canvas 项目

### 3. **@perler-beads/ui-components** - UI 组件库

**包含**:

- 所有 `src/components/*.tsx` 文件
- 相关类型定义
- 样式文件

**特点**:

- React 组件
- 可配置、可复用
- 支持 Tailwind CSS

**组件分类**:

- **画布组件**: PixelatedPreviewCanvas, FocusCanvas
- **工具组件**: FloatingToolbar, MagnifierTool
- **面板组件**: ColorPanel, SettingsPanel
- **弹窗组件**: DownloadSettingsModal, DonationModal

### 4. **@perler-beads/hooks** - React Hooks 库

**包含**:

- `hooks/useManualEditingState.ts`
- `hooks/usePixelEditingOperations.ts`
- 其他自定义 Hooks

**特点**:

- 状态逻辑复用
- 与具体组件解耦

### 5. **@perler-beads/web-app** - Web 应用（当前项目）

**包含**:

- `src/app/*` - 页面和路由
- 应用级配置
- PWA 配置

**依赖**:

- @perler-beads/core
- @perler-beads/canvas-utils
- @perler-beads/ui-components
- @perler-beads/hooks

### 分包结构图

```
@perler-beads/web-app (Next.js App)
    ├── depends on → @perler-beads/ui-components
    │                   ├── depends on → @perler-beads/hooks
    │                   └── depends on → @perler-beads/canvas-utils
    │                                       └── depends on → @perler-beads/core
    └── depends on → @perler-beads/core (直接依赖)
```

### 分包优势

1. **代码复用**: 核心算法可用于其他项目
2. **独立维护**: 每个包有独立的版本和文档
3. **按需加载**: 用户只加载需要的功能
4. **团队协作**: 不同团队维护不同的包
5. **开源友好**: 核心包可单独开源

### Monorepo 工具推荐

- **Turborepo**: 高性能构建系统
- **Nx**: 功能全面的 Monorepo 工具
- **pnpm workspace**: 轻量级方案
- **Lerna**: 传统 Monorepo 工具

---

## 🔐 数据持久化

### LocalStorage 使用

**主页面存储**:

```typescript
- 'palette_selections': 自定义色板选择
```

**专心模式存储**:

```typescript
- 'focusMode_pixelData': 像素网格数据
- 'focusMode_gridDimensions': 网格尺寸
- 'focusMode_colorCounts': 颜色统计
- 'focusMode_selectedColorSystem': 色号系统
```

### 数据流转

```
主页面 → localStorage → 专心模式
           ↑               ↓
      导出/导入         实时保存
```

---

## 🎨 UI/UX 设计亮点

### 1. 渐进式引导

```
图片上传 → 自动处理 → 预览结果 → 微调参数 → 手动编辑 → 专心制作
（简单）                                              （专业）
```

### 2. 响应式设计

- 移动端优化触摸交互
- 桌面端支持鼠标悬停
- 自适应布局

### 3. 暗黑模式

- 全局暗黑模式支持
- 动态检测并适配
- 画布颜色自动调整

### 4. 无障碍设计

- 语义化 HTML
- ARIA 属性支持
- 键盘导航友好

---

## 🐛 已知限制与改进方向

### 当前限制

1. **大图处理**: 超大尺寸图片可能导致浏览器卡顿
2. **颜色空间**: 仅支持 RGB，未使用 LAB/LCH 更精确的色彩空间
3. **离线支持**: PWA 功能有限，大部分依赖在线
4. **协作功能**: 缺少多人协作和云端同步

### 改进建议

1. **性能优化**
   - 引入 Web Workers 处理图像
   - 使用 WebAssembly 加速算法
   - 实现真正的虚拟化渲染

2. **算法改进**
   - 支持 CIEDE2000 色差计算
   - 添加抖动算法（Floyd-Steinberg）
   - 智能边缘检测与保护

3. **功能扩展**
   - 支持图层管理
   - 批量处理多张图片
   - AI 辅助优化（去背景、风格化）
   - 3D 预览效果

4. **数据管理**
   - 云端存储与同步
   - 项目历史版本管理
   - 导出为多种格式（PDF、SVG）

---

## 📚 技术债务

1. **类型安全**: 部分组件缺少完整的 TypeScript 类型
2. **测试覆盖**: 缺少单元测试和集成测试
3. **文档**: 缺少 API 文档和组件文档
4. **国际化**: 仅支持中文，未实现 i18n
5. **错误处理**: 部分错误仅使用 alert，用户体验不佳

---

## 🚀 部署建议

### Vercel 部署（推荐）

```bash
# 安装 Vercel CLI
npm i -g vercel

# 部署
vercel
```

### 自托管部署

```bash
# 构建
npm run build

# 启动
npm start
```

### Docker 部署

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

---

## 📝 总结

这个项目展示了一个完整的图像处理 Web 应用的设计思路，从算法到 UI，从单页应用到多模式交互，都有较为成熟的实现。核心算法简洁高效，UI 设计注重用户体验，代码结构清晰，非常适合作为学习 Next.js 和 Canvas 的示例项目。

通过合理的分包，可以将项目中的核心能力抽取为独立的库，服务于更广泛的拼豆社区和图像处理场景。

---

**文档版本**: 1.0
**生成日期**: 2026-01-31
**作者**: AI Assistant
**项目地址**: <https://github.com/Zippland/perler-beads>
