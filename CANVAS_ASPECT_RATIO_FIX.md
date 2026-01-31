# 画布比例修复说明

## 问题描述

用户上传图片后，画布显示存在两个问题:
1. **画布没有按照原始图片的比例显示** - 导致图片变形
2. **画布大小不合适** - 需要自动缩放，让图片占据画布容器 80% 的区域

## 根本原因

在新版 UI (`src/app/home/page.tsx`) 中，缺少了设置像素化画布尺寸的逻辑:
- 没有根据原始图片的宽高比计算画布的 `width` 和 `height`
- 没有根据网格数量动态调整画布大小
- 没有在处理完成后自动计算初始缩放比例

## 解决方案

### 1. 保持原始图片的宽高比

在 `processUploadedImage` 函数中添加了正确的画布尺寸计算逻辑:

```typescript
// 计算网格尺寸，保持原始图片的宽高比
const N = granularity;
const aspectRatio = img.height / img.width;
const M = Math.round(N * aspectRatio);

// 计算像素化画布的输出尺寸
const baseWidth = 500;
const minCellSize = 4; // 每个格子的最小尺寸（像素）
const recommendedCellSize = 6; // 推荐的格子尺寸（像素）

let outputWidth = baseWidth;

// 如果格子数量大于100，计算需要的画布宽度
if (N > 100) {
  const requiredWidthForMinSize = N * minCellSize;
  const requiredWidthForRecommendedSize = N * recommendedCellSize;

  // 使用推荐尺寸，但不超过屏幕宽度的90%（最大1200px）
  const maxWidth = Math.min(1200, window.innerWidth * 0.9);
  outputWidth = Math.min(maxWidth, Math.max(baseWidth, requiredWidthForRecommendedSize));

  // 确保不小于最小要求
  outputWidth = Math.max(outputWidth, requiredWidthForMinSize);
}

// 根据宽高比计算输出高度，保持原始图片比例
const outputHeight = Math.round(outputWidth * aspectRatio);

// 设置像素化画布的实际尺寸（保持原始图片的宽高比）
pixelatedCanvas.width = outputWidth;
pixelatedCanvas.height = outputHeight;
```

### 2. 自动计算初始缩放比例

在图片处理完成后，自动计算缩放比例，让图片占据容器的 80% 空间:

```typescript
// 计算初始缩放比例，让图片占据容器的80%空间
setTimeout(() => {
    const container = pixelatedCanvas.parentElement;
    if (container) {
        const containerWidth = container.clientWidth;
        const containerHeight = container.clientHeight;
        const canvasWidth = pixelatedCanvas.width;
        const canvasHeight = pixelatedCanvas.height;

        // 计算缩放比例，使图片占据80%的容器空间
        const scaleX = (containerWidth * 0.8) / canvasWidth;
        const scaleY = (containerHeight * 0.8) / canvasHeight;
        const autoScale = Math.min(scaleX, scaleY, 5); // 最大不超过5倍

        setCanvasScale(Math.max(0.1, autoScale)); // 最小0.1倍
        setCanvasOffset({ x: 0, y: 0 }); // 重置位置到中心

        console.log(`Auto-scale calculated: container ${containerWidth}x${containerHeight}, canvas ${canvasWidth}x${canvasHeight}, scale ${autoScale.toFixed(2)}`);
    }
}, 100);
```

## 技术细节

### 宽高比计算
- `aspectRatio = img.height / img.width` - 计算原始图片的宽高比
- `M = Math.round(N * aspectRatio)` - 根据横轴切割数量和宽高比计算纵轴切割数量
- `outputHeight = Math.round(outputWidth * aspectRatio)` - 根据宽度和宽高比计算画布高度

### 动态画布大小调整
- **基础宽度**: 500px
- **最小单元格大小**: 4px
- **推荐单元格大小**: 6px
- **最大宽度**: 1200px 或屏幕宽度的 90%（取较小值）

当网格数量（N）大于 100 时，会自动增加画布宽度，以确保每个格子有足够的显示空间。

### 自动缩放逻辑
- 计算容器宽度和高度的 80%
- 根据画布实际尺寸计算缩放比例
- 选择较小的缩放比例（scaleX 和 scaleY），确保图片完全显示在容器内
- 限制缩放范围：最小 0.1 倍，最大 5 倍
- 使用 `setTimeout` 延迟 100ms 执行，确保 DOM 已更新

## 效果验证

修复后，画布将:
1. ✅ 保持原始图片的宽高比，不会变形
2. ✅ 根据网格数量自动调整画布大小
3. ✅ 自动缩放到合适的大小（占据容器 80% 的空间）
4. ✅ 支持用户手动缩放和拖拽

## 相关文件

- `src/app/home/page.tsx` - 主页面，包含画布尺寸计算和自动缩放逻辑
- `src/components/PixelatedPreviewCanvas.tsx` - 画布组件，负责渲染
- `CANVAS_ZOOM_GUIDE.md` - 画布缩放和拖拽功能说明

## 参考

此修复参考了旧版页面 (`src/app/page.tsx`) 中的画布尺寸计算逻辑，确保新版 UI 具有相同的功能和体验。
