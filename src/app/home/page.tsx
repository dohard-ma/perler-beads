'use client';

import React, { useState, useRef, ChangeEvent, DragEvent, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';

// 导入像素化工具和类型
import {
    PixelationMode,
    calculatePixelGrid,
    PaletteColor,
    MappedPixel,
    hexToRgb,
    colorDistance,
    findClosestPaletteColor
} from '../../utils/pixelation';

// 导入工具函数
import { GridDownloadOptions } from '../../types/downloadTypes';
import { downloadImage, importCsvData, exportCsvData } from '../../utils/imageDownloader';
import {
    convertPaletteToColorSystem,
    getColorKeyByHex,
    getMardToHexMapping,
    sortColorsByHue,
    ColorSystem
} from '../../utils/colorSystemUtils';

// 导入组件
import PixelatedPreviewCanvas from '../../components/PixelatedPreviewCanvas';
import GridTooltip from '../../components/GridTooltip';
import { loadPaletteSelections, presetToSelections, PaletteSelections } from '../../utils/localStorageUtils';

// 获取MARD色号映射
const mardToHexMapping = getMardToHexMapping();

// 预处理调色板数据
const fullBeadPalette: PaletteColor[] = Object.entries(mardToHexMapping)
    .map(([mardKey, hex]) => {
        const rgb = hexToRgb(hex);
        if (!rgb) {
            console.warn(`Invalid hex code "${hex}" for MARD key "${mardKey}". Skipping.`);
            return null;
        }
        return { key: hex, hex, rgb };
    })
    .filter((color): color is PaletteColor => color !== null);

// 背景色号列表
const BACKGROUND_COLOR_KEYS = new Set<string>([
    '#FFFFFF', // H1 白色
    '#F5F5DC'  // T1 米白色
]);

// 历史记录项类型
interface HistoryItem {
    id: string;
    type: 'ai' | 'direct';
    status: 'PROCESSING' | 'READY' | 'FAILED';
    thumbnail?: string;
    time: string;
    mappedPixelData?: MappedPixel[][];
    gridDimensions?: { N: number; M: number };
    colorCounts?: { [key: string]: { count: number; color: string } };
    totalBeadCount?: number;
    originalImageSrc?: string;
}

export default function ModernHome() {
    const router = useRouter();

    // 权限相关
    const [accessCode, setAccessCode] = useState<string>('');
    const [isAuthorized, setIsAuthorized] = useState<boolean>(false);
    const [quota, setQuota] = useState<number>(10);
    const [codeInput, setCodeInput] = useState<string>('');

    // 历史记录
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [activeItemId, setActiveItemId] = useState<string | null>(null);

    // UI状态
    const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
    const [isUploadDialogOpen, setIsUploadDialogOpen] = useState<boolean>(false);
    const [isParamsPanelOpen, setIsParamsPanelOpen] = useState<boolean>(false);
    const [pendingFile, setPendingFile] = useState<File | null>(null);

    // 原有状态管理
    const [originalImageSrc, setOriginalImageSrc] = useState<string | null>(null);
    const [granularity, setGranularity] = useState<number>(100);
    const [similarityThreshold, setSimilarityThreshold] = useState<number>(30);
    const [pixelationMode, setPixelationMode] = useState<PixelationMode>(PixelationMode.Dominant);
    const [selectedColorSystem] = useState<ColorSystem>('MARD');

    const [activeBeadPalette, setActiveBeadPalette] = useState<PaletteColor[]>(fullBeadPalette);
    const [excludedColorKeys, setExcludedColorKeys] = useState<Set<string>>(new Set());
    const [mappedPixelData, setMappedPixelData] = useState<MappedPixel[][] | null>(null);
    const [gridDimensions, setGridDimensions] = useState<{ N: number; M: number } | null>(null);
    const [colorCounts, setColorCounts] = useState<{ [key: string]: { count: number; color: string } } | null>(null);
    const [totalBeadCount, setTotalBeadCount] = useState<number>(0);
    const [tooltipData, setTooltipData] = useState<{ x: number, y: number, key: string, color: string } | null>(null);
    const [customPaletteSelections, setCustomPaletteSelections] = useState<PaletteSelections>({});
    const [highlightColorKey, setHighlightColorKey] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);

    // 工作模式：自动优化 / 手动编辑
    const [workMode, setWorkMode] = useState<'auto' | 'manual'>('auto');
    const [selectedColor] = useState<MappedPixel | null>(null);

    // 画布缩放和平移状态
    const [canvasScale, setCanvasScale] = useState<number>(1);
    const [canvasOffset, setCanvasOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
    const [lastTouchDistance, setLastTouchDistance] = useState<number | null>(null);

    // Refs
    const originalCanvasRef = useRef<HTMLCanvasElement>(null);
    const pixelatedCanvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // 初始化：检查本地存储的邀请码
    useEffect(() => {
        const savedCode = localStorage.getItem('accessCode');
        const savedQuota = localStorage.getItem('quota');
        const savedHistory = localStorage.getItem('history');

        if (savedCode) {
            setAccessCode(savedCode);
            setIsAuthorized(true);
        }

        if (savedQuota) {
            setQuota(parseInt(savedQuota));
        }

        if (savedHistory) {
            try {
                const parsedHistory = JSON.parse(savedHistory);
                setHistory(parsedHistory);
            } catch (e) {
                console.error('Failed to parse history:', e);
            }
        }
    }, []);

    // 保存历史记录到本地存储
    useEffect(() => {
        if (history.length > 0) {
            localStorage.setItem('history', JSON.stringify(history));
        }
    }, [history]);

    // 保存额度到本地存储
    useEffect(() => {
        localStorage.setItem('quota', quota.toString());
    }, [quota]);

    // 邀请码验证
    const verifyCode = useCallback(() => {
        const trimmedCode = codeInput.trim();
        if (trimmedCode.length === 10) {
            localStorage.setItem('accessCode', trimmedCode);
            setAccessCode(trimmedCode);
            setIsAuthorized(true);
            setCodeInput('');
        } else {
            alert('请输入有效的10位邀请码');
        }
    }, [codeInput]);

    // 侧边栏切换
    const toggleSidebar = useCallback(() => {
        setIsSidebarOpen(prev => !prev);
    }, []);

    // 参数面板切换
    const toggleParamsPanel = useCallback(() => {
        setIsParamsPanelOpen(prev => !prev);
    }, []);

    // 打开上传对话框
    const triggerUpload = useCallback(() => {
        fileInputRef.current?.click();
    }, []);

    // 提交任务（AI或直接生成）
    const submitTask = useCallback((type: 'ai' | 'direct') => {
        if (!pendingFile) return;

        const newItem: HistoryItem = {
            id: Date.now().toString(),
            type,
            status: type === 'ai' ? 'PROCESSING' : 'READY',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        setHistory(prev => [newItem, ...prev]);
        setIsUploadDialogOpen(false);

        if (type === 'ai') {
            // 模拟AI处理（实际应调用后端API）
            setTimeout(() => {
                setHistory(prev => prev.map(item =>
                    item.id === newItem.id
                        ? { ...item, status: 'READY' as const }
                        : item
                ));
                setQuota(prev => Math.max(0, prev - 1));
            }, 5000);

            // 处理文件
            processFile(pendingFile, newItem.id);
        } else {
            // 直接生成
            processFile(pendingFile, newItem.id);
            setActiveItemId(newItem.id);
        }

        setPendingFile(null);

        // 移动端自动关闭侧边栏
        if (window.innerWidth < 768) {
            setTimeout(() => setIsSidebarOpen(false), 500);
        }
    }, [pendingFile]);

    // 选择历史项
    const selectHistoryItem = useCallback((id: string) => {
        const item = history.find(h => h.id === id);
        if (!item || item.status !== 'READY') return;

        setActiveItemId(id);

        // 恢复该项的数据
        if (item.mappedPixelData && item.gridDimensions) {
            setMappedPixelData(item.mappedPixelData);
            setGridDimensions(item.gridDimensions);
            setColorCounts(item.colorCounts || null);
            setTotalBeadCount(item.totalBeadCount || 0);
            setOriginalImageSrc(item.originalImageSrc || null);
        }

        // 移动端自动关闭侧边栏
        if (window.innerWidth < 768) {
            setIsSidebarOpen(false);
        }
    }, [history]);

    // 初始化调色板选择
    useEffect(() => {
        const savedSelections = loadPaletteSelections();
        if (savedSelections && Object.keys(savedSelections).length > 0) {
            const allHexValues = fullBeadPalette.map(color => color.hex.toUpperCase());
            const validSelections: PaletteSelections = {};
            let hasValidData = false;

            Object.entries(savedSelections).forEach(([key, value]) => {
                if (/^#[0-9A-F]{6}$/i.test(key) && allHexValues.includes(key.toUpperCase())) {
                    validSelections[key.toUpperCase()] = value;
                    hasValidData = true;
                }
            });

            if (hasValidData) {
                setCustomPaletteSelections(validSelections);
            } else {
                const initialSelections = presetToSelections(allHexValues, allHexValues);
                setCustomPaletteSelections(initialSelections);
            }
        } else {
            const allHexValues = fullBeadPalette.map(color => color.hex.toUpperCase());
            const initialSelections = presetToSelections(allHexValues, allHexValues);
            setCustomPaletteSelections(initialSelections);
        }
    }, []);

    // 更新活跃调色板
    useEffect(() => {
        const newActiveBeadPalette = fullBeadPalette.filter(color => {
            const normalizedHex = color.hex.toUpperCase();
            const isSelectedInCustomPalette = customPaletteSelections[normalizedHex];
            const isNotExcluded = !excludedColorKeys.has(normalizedHex);
            return isSelectedInCustomPalette && isNotExcluded;
        });
        const convertedPalette = convertPaletteToColorSystem(newActiveBeadPalette, selectedColorSystem);
        setActiveBeadPalette(convertedPalette);
    }, [customPaletteSelections, excludedColorKeys, selectedColorSystem]);

    // 当前网格颜色
    const currentGridColors = useMemo(() => {
        if (!mappedPixelData) return [];
        const uniqueColorsMap = new Map<string, MappedPixel>();
        mappedPixelData.flat().forEach(cell => {
            if (cell && cell.color && !cell.isExternal) {
                const hexKey = cell.color.toUpperCase();
                if (!uniqueColorsMap.has(hexKey)) {
                    uniqueColorsMap.set(hexKey, { key: cell.key, color: cell.color });
                }
            }
        });

        const originalColors = Array.from(uniqueColorsMap.values());
        const colorData = originalColors.map(color => {
            const displayKey = getColorKeyByHex(color.color.toUpperCase(), selectedColorSystem);
            return {
                key: displayKey,
                color: color.color
            };
        });

        return sortColorsByHue(colorData);
    }, [mappedPixelData, selectedColorSystem]);

    // 文件处理函数
    const processFile = async (file: File, itemId?: string) => {
        const fileName = file.name.toLowerCase();

        if (fileName.endsWith('.csv')) {
            // 处理CSV文件
            try {
                const result = await importCsvData(file);
                setMappedPixelData(result.mappedPixelData);
                setGridDimensions(result.gridDimensions);

                // 统计颜色
                const counts: { [key: string]: { count: number; color: string } } = {};
                let total = 0;

                result.mappedPixelData.forEach(row => {
                    row.forEach(cell => {
                        if (!cell.isExternal) {
                            const hexKey = cell.color.toUpperCase();
                            if (!counts[hexKey]) {
                                counts[hexKey] = { count: 0, color: cell.color };
                            }
                            counts[hexKey].count++;
                            total++;
                        }
                    });
                });

                setColorCounts(counts);
                setTotalBeadCount(total);
                setOriginalImageSrc(null);

                // 更新历史记录
                if (itemId) {
                    setHistory(prev => prev.map(item =>
                        item.id === itemId
                            ? {
                                ...item,
                                mappedPixelData: result.mappedPixelData,
                                gridDimensions: result.gridDimensions,
                                colorCounts: counts,
                                totalBeadCount: total
                            }
                            : item
                    ));
                }
            } catch (error) {
                console.error('CSV import error:', error);
                alert('CSV文件导入失败，请检查文件格式');

                if (itemId) {
                    setHistory(prev => prev.map(item =>
                        item.id === itemId ? { ...item, status: 'FAILED' as const } : item
                    ));
                }
            }
        } else {
            // 处理图片文件
            const reader = new FileReader();
            reader.onload = (e) => {
                const imgSrc = e.target?.result as string;
                setOriginalImageSrc(imgSrc);
                processUploadedImage(imgSrc, itemId);
            };
            reader.onerror = () => {
                if (itemId) {
                    setHistory(prev => prev.map(item =>
                        item.id === itemId ? { ...item, status: 'FAILED' as const } : item
                    ));
                }
            };
            reader.readAsDataURL(file);
        }
    };

    const processUploadedImage = (imgSrc: string, itemId?: string) => {
        setIsProcessing(true);
        const img = new Image();
        img.onload = () => {
            const canvas = originalCanvasRef.current;
            const pixelatedCanvas = pixelatedCanvasRef.current;
            if (!canvas || !pixelatedCanvas) {
                setIsProcessing(false);
                return;
            }

            const ctx = canvas.getContext('2d');
            if (!ctx) {
                setIsProcessing(false);
                return;
            }

            // 设置原始画布尺寸
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.drawImage(img, 0, 0);

            // 计算网格尺寸，保持原始图片的宽高比
            const N = granularity;
            const aspectRatio = img.height / img.width;
            const M = Math.round(N * aspectRatio);

            // 计算像素化画布的输出尺寸
            const baseWidth = 500;
            const minCellSize = 4;
            const recommendedCellSize = 6;

            let outputWidth = baseWidth;

            if (N > 100) {
                const requiredWidthForMinSize = N * minCellSize;
                const requiredWidthForRecommendedSize = N * recommendedCellSize;
                const maxWidth = Math.min(1200, window.innerWidth * 0.9);
                outputWidth = Math.min(maxWidth, Math.max(baseWidth, requiredWidthForRecommendedSize));
                outputWidth = Math.max(outputWidth, requiredWidthForMinSize);
            }

            const outputHeight = Math.round(outputWidth * aspectRatio);
            pixelatedCanvas.width = outputWidth;
            pixelatedCanvas.height = outputHeight;

            console.log(`Canvas dimensions: Output ${outputWidth}x${outputHeight}, Grid ${N}x${M}, AspectRatio ${aspectRatio.toFixed(2)}`);

            setGridDimensions({ N, M });

            // 计算初始像素网格
            const t1FallbackColor: PaletteColor = {
                key: '#FFFFFF',
                hex: '#FFFFFF',
                rgb: { r: 255, g: 255, b: 255 }
            };

            const initialMappedData = calculatePixelGrid(
                ctx,
                img.width,
                img.height,
                N,
                M,
                activeBeadPalette,
                pixelationMode,
                t1FallbackColor
            );

            // 应用颜色合并
            const mergedData = applyColorMerging(initialMappedData, N, M, similarityThreshold);

            // 应用背景移除
            const finalData = applyBackgroundRemoval(mergedData, N, M);

            setMappedPixelData(finalData);

            // 统计颜色
            const counts: { [key: string]: { count: number; color: string } } = {};
            let total = 0;

            finalData.forEach(row => {
                row.forEach(cell => {
                    if (!cell.isExternal) {
                        const hexKey = cell.color.toUpperCase();
                        if (!counts[hexKey]) {
                            counts[hexKey] = { count: 0, color: cell.color };
                        }
                        counts[hexKey].count++;
                        total++;
                    }
                });
            });

            setColorCounts(counts);
            setTotalBeadCount(total);
            setIsProcessing(false);

            // 更新历史记录
            if (itemId) {
                setHistory(prev => prev.map(item =>
                    item.id === itemId
                        ? {
                            ...item,
                            mappedPixelData: finalData,
                            gridDimensions: { N, M },
                            colorCounts: counts,
                            totalBeadCount: total,
                            originalImageSrc: imgSrc,
                            thumbnail: imgSrc
                        }
                        : item
                ));
            }

            // 计算初始缩放比例
            setTimeout(() => {
                const container = pixelatedCanvas.parentElement;
                if (container) {
                    const containerWidth = container.clientWidth;
                    const containerHeight = container.clientHeight;
                    const canvasWidth = pixelatedCanvas.width;
                    const canvasHeight = pixelatedCanvas.height;

                    const scaleX = (containerWidth * 0.8) / canvasWidth;
                    const scaleY = (containerHeight * 0.8) / canvasHeight;
                    const autoScale = Math.min(scaleX, scaleY, 5);

                    setCanvasScale(Math.max(0.1, autoScale));
                    setCanvasOffset({ x: 0, y: 0 });

                    console.log(`Auto-scale calculated: container ${containerWidth}x${containerHeight}, canvas ${canvasWidth}x${canvasHeight}, scale ${autoScale.toFixed(2)}`);
                }
            }, 100);
        };

        img.onerror = () => {
            alert('图片加载失败');
            setIsProcessing(false);

            if (itemId) {
                setHistory(prev => prev.map(item =>
                    item.id === itemId ? { ...item, status: 'FAILED' as const } : item
                ));
            }
        };

        img.src = imgSrc;
    };

    // 颜色合并算法
    const applyColorMerging = (
        data: MappedPixel[][],
        N: number,
        M: number,
        threshold: number
    ): MappedPixel[][] => {
        const visited: boolean[][] = Array(M).fill(null).map(() => Array(N).fill(false));
        const result: MappedPixel[][] = data.map(row => row.map(cell => ({ ...cell })));

        const getNeighbors = (row: number, col: number) => {
            const neighbors: { row: number; col: number }[] = [];
            if (row > 0) neighbors.push({ row: row - 1, col });
            if (row < M - 1) neighbors.push({ row: row + 1, col });
            if (col > 0) neighbors.push({ row, col: col - 1 });
            if (col < N - 1) neighbors.push({ row, col: col + 1 });
            return neighbors;
        };

        const bfs = (startRow: number, startCol: number) => {
            const queue: { row: number; col: number }[] = [{ row: startRow, col: startCol }];
            const region: { row: number; col: number }[] = [];
            const startColor = result[startRow][startCol].color;
            const startRgb = hexToRgb(startColor);
            if (!startRgb) return;

            visited[startRow][startCol] = true;

            while (queue.length > 0) {
                const current = queue.shift()!;
                region.push(current);

                for (const neighbor of getNeighbors(current.row, current.col)) {
                    if (!visited[neighbor.row][neighbor.col]) {
                        const neighborCell = result[neighbor.row][neighbor.col];
                        const neighborRgb = hexToRgb(neighborCell.color);
                        if (neighborRgb && colorDistance(startRgb, neighborRgb) <= threshold) {
                            visited[neighbor.row][neighbor.col] = true;
                            queue.push(neighbor);
                        }
                    }
                }
            }

            // 找出区域内最常见的色号
            const colorKeyCount: { [key: string]: number } = {};
            region.forEach(({ row, col }) => {
                const hexKey = result[row][col].color.toUpperCase();
                colorKeyCount[hexKey] = (colorKeyCount[hexKey] || 0) + 1;
            });

            let dominantKey = '';
            let maxCount = 0;
            for (const [key, count] of Object.entries(colorKeyCount)) {
                if (count > maxCount) {
                    maxCount = count;
                    dominantKey = key;
                }
            }

            // 将区域内所有单元格设置为主导颜色
            region.forEach(({ row, col }) => {
                const paletteColor = activeBeadPalette.find(c => c.hex.toUpperCase() === dominantKey);
                if (paletteColor) {
                    result[row][col] = {
                        key: paletteColor.key,
                        color: paletteColor.hex
                    };
                }
            });
        };

        for (let row = 0; row < M; row++) {
            for (let col = 0; col < N; col++) {
                if (!visited[row][col]) {
                    bfs(row, col);
                }
            }
        }

        return result;
    };

    // 背景移除算法
    const applyBackgroundRemoval = (
        data: MappedPixel[][],
        N: number,
        M: number
    ): MappedPixel[][] => {
        const result: MappedPixel[][] = data.map(row => row.map(cell => ({ ...cell })));
        const visited: boolean[][] = Array(M).fill(null).map(() => Array(N).fill(false));

        const floodFill = (startRow: number, startCol: number) => {
            const queue: { row: number; col: number }[] = [{ row: startRow, col: startCol }];
            const startColor = result[startRow][startCol].color.toUpperCase();

            if (!BACKGROUND_COLOR_KEYS.has(startColor)) return;

            visited[startRow][startCol] = true;

            while (queue.length > 0) {
                const { row, col } = queue.shift()!;
                result[row][col].isExternal = true;

                const neighbors = [
                    { row: row - 1, col },
                    { row: row + 1, col },
                    { row, col: col - 1 },
                    { row, col: col + 1 }
                ];

                for (const neighbor of neighbors) {
                    if (
                        neighbor.row >= 0 &&
                        neighbor.row < M &&
                        neighbor.col >= 0 &&
                        neighbor.col < N &&
                        !visited[neighbor.row][neighbor.col]
                    ) {
                        const neighborColor = result[neighbor.row][neighbor.col].color.toUpperCase();
                        if (BACKGROUND_COLOR_KEYS.has(neighborColor)) {
                            visited[neighbor.row][neighbor.col] = true;
                            queue.push(neighbor);
                        }
                    }
                }
            }
        };

        // 从边界开始洪水填充
        for (let col = 0; col < N; col++) {
            if (!visited[0][col]) floodFill(0, col);
            if (!visited[M - 1][col]) floodFill(M - 1, col);
        }
        for (let row = 0; row < M; row++) {
            if (!visited[row][0]) floodFill(row, 0);
            if (!visited[row][N - 1]) floodFill(row, N - 1);
        }

        return result;
    };

    // 重新处理当前图像
    const reprocessImage = useCallback(() => {
        if (originalImageSrc) {
            processUploadedImage(originalImageSrc);
        } else if (mappedPixelData && gridDimensions) {
            // 如果是从CSV导入的，重新应用算法
            const mergedData = applyColorMerging(mappedPixelData, gridDimensions.N, gridDimensions.M, similarityThreshold);
            const finalData = applyBackgroundRemoval(mergedData, gridDimensions.N, gridDimensions.M);
            setMappedPixelData(finalData);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [originalImageSrc, mappedPixelData, gridDimensions, granularity, similarityThreshold, pixelationMode, activeBeadPalette]);

    // 文件选择处理
    const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setExcludedColorKeys(new Set());
            setPendingFile(file);
            setIsUploadDialogOpen(true);
        }
        if (event.target) {
            event.target.value = '';
        }
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();
        const file = event.dataTransfer.files?.[0];
        if (file) {
            setExcludedColorKeys(new Set());
            setPendingFile(file);
            setIsUploadDialogOpen(true);
        }
    };

    const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        event.stopPropagation();
    };

    // 画布缩放处理
    const handleWheel = useCallback((e: React.WheelEvent) => {
        e.preventDefault();
        const delta = e.deltaY > 0 ? 0.9 : 1.1;
        setCanvasScale(prev => Math.max(0.5, Math.min(5, prev * delta)));
    }, []);

    // 鼠标拖拽处理
    const handleMouseDown = useCallback((e: React.MouseEvent) => {
        if (e.button === 0) { // 左键
            setIsDragging(true);
            setDragStart({ x: e.clientX - canvasOffset.x, y: e.clientY - canvasOffset.y });
        }
    }, [canvasOffset]);

    const handleMouseMove = useCallback((e: React.MouseEvent) => {
        if (isDragging && dragStart) {
            setCanvasOffset({
                x: e.clientX - dragStart.x,
                y: e.clientY - dragStart.y
            });
        }
    }, [isDragging, dragStart]);

    const handleMouseUp = useCallback(() => {
        setIsDragging(false);
        setDragStart(null);
    }, []);

    // 触摸缩放处理
    const handleTouchStart = useCallback((e: React.TouchEvent) => {
        if (e.touches.length === 2) {
            const touch1 = e.touches[0];
            const touch2 = e.touches[1];
            const distance = Math.hypot(
                touch2.clientX - touch1.clientX,
                touch2.clientY - touch1.clientY
            );
            setLastTouchDistance(distance);
        }
    }, []);

    const handleTouchMove = useCallback((e: React.TouchEvent) => {
        if (e.touches.length === 2 && lastTouchDistance) {
            e.preventDefault();
            const touch1 = e.touches[0];
            const touch2 = e.touches[1];
            const distance = Math.hypot(
                touch2.clientX - touch1.clientX,
                touch2.clientY - touch1.clientY
            );
            const scale = distance / lastTouchDistance;
            setCanvasScale(prev => Math.max(0.5, Math.min(5, prev * scale)));
            setLastTouchDistance(distance);
        }
    }, [lastTouchDistance]);

    const handleTouchEnd = useCallback(() => {
        setLastTouchDistance(null);
    }, []);

    // 重置缩放
    const resetZoom = useCallback(() => {
        setCanvasScale(1);
        setCanvasOffset({ x: 0, y: 0 });
    }, []);

    // 画布交互处理
    const handleCanvasInteraction = (
        clientX: number,
        clientY: number,
        pageX: number,
        pageY: number,
        isClick: boolean,
        isTouchEnd?: boolean
    ) => {
        if (!pixelatedCanvasRef.current || !mappedPixelData || !gridDimensions) return;

        const canvas = pixelatedCanvasRef.current;
        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;

        const cellWidth = canvas.width / gridDimensions.N;
        const cellHeight = canvas.height / gridDimensions.M;

        const col = Math.floor(x / cellWidth);
        const row = Math.floor(y / cellHeight);

        if (row >= 0 && row < gridDimensions.M && col >= 0 && col < gridDimensions.N) {
            const cellData = mappedPixelData[row][col];

            if (isClick && workMode === 'manual' && selectedColor) {
                // 手动编辑模式：修改颜色
                const newMappedPixelData = mappedPixelData.map((rowData, r) =>
                    rowData.map((pixel, c) => {
                        if (r === row && c === col) {
                            return {
                                key: selectedColor.key,
                                color: selectedColor.color
                            } as MappedPixel;
                        }
                        return pixel;
                    })
                );
                setMappedPixelData(newMappedPixelData);

                // 更新统计
                if (colorCounts) {
                    const newColorCounts = { ...colorCounts };

                    if (newColorCounts[cellData.color]) {
                        newColorCounts[cellData.color].count--;
                        if (newColorCounts[cellData.color].count === 0) {
                            delete newColorCounts[cellData.color];
                        }
                    }

                    if (newColorCounts[selectedColor.color]) {
                        newColorCounts[selectedColor.color].count++;
                    } else {
                        newColorCounts[selectedColor.color] = {
                            count: 1,
                            color: selectedColor.color
                        };
                    }

                    setColorCounts(newColorCounts);
                    const newTotal = Object.values(newColorCounts).reduce((sum, item) => sum + item.count, 0);
                    setTotalBeadCount(newTotal);
                }
            } else if (!isClick && workMode === 'auto') {
                // 预览模式：显示提示
                if (isTouchEnd) {
                    setTooltipData(null);
                } else {
                    const displayKey = getColorKeyByHex(cellData.color || '#FFFFFF', selectedColorSystem);
                    setTooltipData({
                        x: pageX,
                        y: pageY,
                        key: displayKey,
                        color: cellData.color || '#FFFFFF'
                    });
                }
            }
        }
    };

    // 排除颜色
    const handleExcludeColor = (hexKey: string) => {
        if (!mappedPixelData || !colorCounts) return;

        const newExcluded = new Set(excludedColorKeys);
        newExcluded.add(hexKey);
        setExcludedColorKeys(newExcluded);

        // 重新映射使用该颜色的像素
        const remainingPalette = activeBeadPalette.filter(c => !newExcluded.has(c.hex.toUpperCase()));

        const newMappedPixelData = mappedPixelData.map(row =>
            row.map(cell => {
                if (cell.color.toUpperCase() === hexKey) {
                    const rgb = hexToRgb(cell.color);
                    if (rgb) {
                        const closestColor = findClosestPaletteColor(rgb, remainingPalette);
                        return {
                            key: closestColor.key,
                            color: closestColor.hex
                        };
                    }
                }
                return cell;
            })
        );

        setMappedPixelData(newMappedPixelData);
    };

    // 下载图纸
    const handleDownload = async () => {
        if (!mappedPixelData || !gridDimensions || !colorCounts) {
            alert('请先生成图纸');
            return;
        }

        const options: GridDownloadOptions = {
            showGrid: true,
            gridInterval: 10,
            showCoordinates: true,
            showCellNumbers: true,
            gridLineColor: '#000000',
            includeStats: true,
            exportCsv: false
        };

        await downloadImage({
            mappedPixelData,
            gridDimensions,
            colorCounts,
            totalBeadCount,
            options,
            activeBeadPalette,
            selectedColorSystem
        });
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col overflow-hidden">
            {/* 隐藏的canvas用于图像处理 */}
            <canvas ref={originalCanvasRef} className="hidden" />

            {/* 权限校验锁屏 */}
            {!isAuthorized && (
                <div className="fixed inset-0 z-100 bg-white dark:bg-gray-900 flex items-center justify-center p-6">
                    <div className="max-w-sm w-full space-y-6 text-center">
                        <div className="w-20 h-20 mx-auto rounded-3xl flex items-center justify-center shadow-lg"
                            style={{ background: 'linear-gradient(to bottom right, #ef4444, #ec4899)' }}>
                            <span className="text-4xl">🔒</span>
                        </div>
                        <div>
                            <h1 className="text-3xl font-black italic text-gray-900 dark:text-white">
                                Pixel<span className="text-pink-500">Bead</span>
                            </h1>
                            <p className="text-gray-500 dark:text-gray-400 text-sm mt-2">请输入您的邀请码以开始创作</p>
                        </div>
                        <div className="space-y-3">
                            <input
                                type="text"
                                value={codeInput}
                                onChange={(e) => setCodeInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && verifyCode()}
                                placeholder="输入 10 位权限码"
                                className="w-full px-5 py-4 bg-gray-100 dark:bg-gray-800 border-none rounded-2xl text-center font-mono font-bold tracking-widest focus:ring-2 focus:ring-pink-500 outline-none text-gray-900 dark:text-white"
                            />
                            <button
                                onClick={verifyCode}
                                className="w-full bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 py-4 rounded-2xl font-bold shadow-xl active:scale-95 transition-transform"
                            >
                                进入系统
                            </button>
                            <p className="text-[10px] text-gray-400">没有邀请码？请联系您的推广员获取</p>
                        </div>
                    </div>
                </div>
            )}

            {/* 主导航栏 */}
            <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3 flex items-center justify-between shrink-0 z-40">
                <div className="flex items-center space-x-2">
                    <button
                        onClick={toggleSidebar}
                        className="p-1 text-gray-500 dark:text-gray-400 lg:hidden"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'linear-gradient(to bottom right, #ef4444, #ec4899)' }}>
                        <span className="text-xl">🍓</span>
                    </div>
                    <div className="hidden xs:block">
                        <h2 className="text-sm font-black leading-tight text-gray-900 dark:text-white">草莓</h2>
                        <p className="text-[10px] text-gray-400">拼豆底稿生成器</p>
                    </div>
                </div>
                <div className="flex items-center space-x-3">
                    <div className="bg-gray-100 dark:bg-gray-700 px-3 py-1.5 rounded-full flex items-center space-x-2">
                        <svg className="w-3 h-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                        </svg>
                        <span className="text-xs font-bold text-gray-600 dark:text-gray-300">{quota}</span>
                    </div>
                    <button onClick={toggleSidebar} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </button>
                </div>
            </header>

            <div className="flex-1 flex overflow-hidden relative">
                {/* 移动端侧边栏遮罩 */}
                {isSidebarOpen && (
                    <div
                        onClick={toggleSidebar}
                        className="fixed inset-0 bg-gray-900/40 z-40 lg:hidden"
                    />
                )}

                {/* 左侧侧边栏 (历史记录) */}
                <aside
                    className={`fixed inset-y-0 left-0 w-72 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col shrink-0 z-50 lg:relative transform transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                        }`}
                    style={{ top: '60px' }}
                >
                    {/* 移动端关闭按钮 */}
                    <div className="p-4 flex justify-between items-center lg:hidden border-b border-gray-100 dark:border-gray-700">
                        <span className="text-sm font-bold text-gray-900 dark:text-white">历史记录</span>
                        <button onClick={toggleSidebar} className="p-1 text-gray-400">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>

                    <div className="p-4 border-b border-gray-100 dark:border-gray-700">
                        <button
                            onClick={triggerUpload}
                            className="w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center space-x-2 shadow-lg transition-transform active:scale-95"
                            style={{ background: 'linear-gradient(to right, #6366f1, #8b5cf6)' }}
                        >
                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                            <span className="text-white">上传新图片</span>
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">历史与队列</h3>
                        {history.length === 0 ? (
                            <div className="text-center py-10 opacity-30">
                                <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                </svg>
                                <p className="text-xs text-gray-500 dark:text-gray-400">暂无记录</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {history.map((item) => (
                                    <div
                                        key={item.id}
                                        onClick={() => item.status === 'READY' && selectHistoryItem(item.id)}
                                        className={`group relative bg-white dark:bg-gray-700 p-2 rounded-2xl border transition-all ${activeItemId === item.id
                                            ? 'border-indigo-500 ring-2 ring-indigo-50 dark:ring-indigo-900'
                                            : 'border-gray-100 dark:border-gray-600'
                                            } ${item.status === 'READY' ? 'cursor-pointer hover:shadow-md' : 'cursor-not-allowed'
                                            }`}
                                    >
                                        <div className="flex space-x-3 items-center">
                                            <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 dark:bg-gray-600 relative shrink-0">
                                                {item.thumbnail && (
                                                    <img
                                                        src={item.thumbnail}
                                                        alt=""
                                                        className={`w-full h-full object-cover ${item.status === 'PROCESSING' ? 'blur-sm grayscale' : ''
                                                            }`}
                                                    />
                                                )}
                                                {item.status === 'PROCESSING' && (
                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                        <div className="w-5 h-5 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                                                    </div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex justify-between items-start">
                                                    <span
                                                        className={`text-[9px] font-black uppercase ${item.type === 'ai' ? 'text-indigo-500' : 'text-gray-400'
                                                            }`}
                                                    >
                                                        {item.type === 'ai' ? 'AI 优化' : '直传原图'}
                                                    </span>
                                                    <span className="text-[8px] text-gray-300 dark:text-gray-500">{item.time}</span>
                                                </div>
                                                <div className="flex items-center mt-0.5">
                                                    <span
                                                        className={`text-[10px] font-bold ${item.status === 'READY'
                                                            ? 'text-green-500'
                                                            : item.status === 'FAILED'
                                                                ? 'text-red-500'
                                                                : 'text-amber-500'
                                                            }`}
                                                    >
                                                        {item.status === 'READY' ? '可编辑' : item.status === 'FAILED' ? '失败' : '生成中...'}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </aside>

                {/* 主编辑区 */}
                <main className="flex-1 bg-gray-50 dark:bg-gray-900 flex flex-col md:flex-row overflow-hidden relative">
                    {/* 编辑器画布区 */}
                    <div className="flex-1 flex flex-col p-4 md:p-8 overflow-hidden items-center justify-center relative">
                        {!mappedPixelData ? (
                            <div
                                onDrop={handleDrop}
                                onDragOver={handleDragOver}
                                onClick={() => fileInputRef.current?.click()}
                                className="w-full max-w-xl border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-3xl flex flex-col items-center justify-center bg-white dark:bg-gray-800 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors cursor-pointer p-8 md:p-12"
                                style={{ aspectRatio: '4/3' }}
                            >
                                <div className="w-12 h-12 md:w-16 md:h-16 rounded-full flex items-center justify-center mb-4"
                                    style={{ background: 'linear-gradient(to bottom right, #6366f1, #8b5cf6)' }}>
                                    <svg className="w-6 h-6 md:w-8 md:h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                                    </svg>
                                </div>
                                <p className="font-bold text-gray-700 dark:text-gray-300 text-sm md:text-base">点击上传或拖拽图片</p>
                                <p className="text-[10px] md:text-xs text-gray-400 mt-2">支持 JPG、PNG 格式</p>
                            </div>
                        ) : (
                            <div className="w-full h-full flex flex-col items-center">
                                <div
                                    className="flex-1 w-full bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden relative flex items-center justify-center"
                                    onWheel={handleWheel}
                                    onMouseDown={handleMouseDown}
                                    onMouseMove={handleMouseMove}
                                    onMouseUp={handleMouseUp}
                                    onMouseLeave={handleMouseUp}
                                    onTouchStart={handleTouchStart}
                                    onTouchMove={handleTouchMove}
                                    onTouchEnd={handleTouchEnd}
                                    style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                                >
                                    {isProcessing && (
                                        <div className="absolute inset-0 bg-white/80 dark:bg-gray-900/80 flex items-center justify-center z-10">
                                            <div className="text-center">
                                                <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">处理中...</p>
                                            </div>
                                        </div>
                                    )}

                                    {/* 缩放控制按钮 */}
                                    <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
                                        <button
                                            onClick={() => setCanvasScale(prev => Math.min(5, prev * 1.2))}
                                            className="w-10 h-10 bg-white dark:bg-gray-700 rounded-lg shadow-lg flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                                            title="放大"
                                        >
                                            <svg className="w-5 h-5 text-gray-700 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                            </svg>
                                        </button>
                                        <button
                                            onClick={() => setCanvasScale(prev => Math.max(0.5, prev * 0.8))}
                                            className="w-10 h-10 bg-white dark:bg-gray-700 rounded-lg shadow-lg flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                                            title="缩小"
                                        >
                                            <svg className="w-5 h-5 text-gray-700 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                                            </svg>
                                        </button>
                                        <button
                                            onClick={resetZoom}
                                            className="w-10 h-10 bg-white dark:bg-gray-700 rounded-lg shadow-lg flex items-center justify-center hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                                            title="重置"
                                        >
                                            <svg className="w-5 h-5 text-gray-700 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                                            </svg>
                                        </button>
                                    </div>

                                    {/* 缩放提示 */}
                                    <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-20 bg-black/70 text-white px-3 py-1 rounded-full text-xs">
                                        {Math.round(canvasScale * 100)}%
                                    </div>

                                    <div
                                        style={{
                                            transform: `translate(${canvasOffset.x}px, ${canvasOffset.y}px) scale(${canvasScale})`,
                                            transformOrigin: 'center',
                                            transition: isDragging ? 'none' : 'transform 0.1s ease-out',
                                            maxWidth: '100%',
                                            maxHeight: '100%'
                                        }}
                                    >
                                        <PixelatedPreviewCanvas
                                            mappedPixelData={mappedPixelData}
                                            gridDimensions={gridDimensions}
                                            isManualColoringMode={workMode === 'manual'}
                                            canvasRef={pixelatedCanvasRef}
                                            onInteraction={handleCanvasInteraction}
                                            highlightColorKey={highlightColorKey}
                                            onHighlightComplete={() => setHighlightColorKey(null)}
                                        />
                                    </div>
                                </div>

                                {/* 移动端参数触发按钮 */}
                                <div className="w-full py-4 flex justify-between items-center md:hidden">
                                    <button
                                        onClick={toggleParamsPanel}
                                        className="bg-white dark:bg-gray-800 px-4 py-2 rounded-lg text-xs font-bold border border-gray-200 dark:border-gray-700 flex items-center space-x-2"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                                        </svg>
                                        <span>参数调整</span>
                                    </button>
                                    <button
                                        onClick={handleDownload}
                                        className="px-6 py-2 rounded-lg text-xs font-bold shadow-lg text-white"
                                        style={{ background: 'linear-gradient(to right, #6366f1, #8b5cf6)' }}
                                    >
                                        下载底稿
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* 右侧参数设置区 */}
                    <aside
                        className={`fixed md:relative inset-y-0 right-0 w-72 md:w-80 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex flex-col shrink-0 p-6 overflow-y-auto transform transition-transform duration-300 z-50 ${isParamsPanelOpen ? 'translate-x-0' : 'translate-x-full md:translate-x-0'
                            }`}
                        style={{ top: '60px' }}
                    >
                        <div className="flex justify-between items-center md:hidden mb-6">
                            <span className="font-bold text-gray-900 dark:text-white">参数设置</span>
                            <button onClick={toggleParamsPanel} className="p-1 text-gray-400">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <div className="space-y-8">
                            {/* 工作模式 */}
                            <div>
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block">工作模式</label>
                                <div className="grid grid-cols-2 gap-2 bg-gray-50 dark:bg-gray-700 p-1 rounded-xl">
                                    <button
                                        onClick={() => setWorkMode('auto')}
                                        className={`text-xs font-bold py-2 rounded-lg transition-all ${workMode === 'auto'
                                            ? 'bg-white dark:bg-gray-600 shadow-sm text-indigo-600 dark:text-indigo-400'
                                            : 'text-gray-500 dark:text-gray-400'
                                            }`}
                                    >
                                        自动优化
                                    </button>
                                    <button
                                        onClick={() => setWorkMode('manual')}
                                        className={`text-xs font-bold py-2 rounded-lg transition-all ${workMode === 'manual'
                                            ? 'bg-white dark:bg-gray-600 shadow-sm text-indigo-600 dark:text-indigo-400'
                                            : 'text-gray-500 dark:text-gray-400'
                                            }`}
                                    >
                                        手动编辑
                                    </button>
                                </div>
                            </div>

                            {/* 参数设置 */}
                            <div>
                                <div className="flex justify-between items-end mb-4">
                                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest block">参数设置</label>
                                    <span className="text-[10px] font-bold text-gray-400">
                                        {granularity} × {gridDimensions ? Math.round(granularity * (gridDimensions.M / gridDimensions.N)) : granularity}
                                    </span>
                                </div>
                                <div className="space-y-6">
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-xs font-bold">
                                            <span className="text-gray-600 dark:text-gray-400 text-[11px]">横轴切割 (10-300)</span>
                                            <span className="text-indigo-600 dark:text-indigo-400">{granularity}</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="10"
                                            max="300"
                                            value={granularity}
                                            onChange={(e) => setGranularity(parseInt(e.target.value))}
                                            onMouseUp={reprocessImage}
                                            onTouchEnd={reprocessImage}
                                            className="w-full accent-indigo-600 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-xs font-bold">
                                            <span className="text-gray-600 dark:text-gray-400 text-[11px]">颜色合并 (0-100)</span>
                                            <span className="text-indigo-600 dark:text-indigo-400">{similarityThreshold}</span>
                                        </div>
                                        <input
                                            type="range"
                                            min="0"
                                            max="100"
                                            value={similarityThreshold}
                                            onChange={(e) => setSimilarityThreshold(parseInt(e.target.value))}
                                            onMouseUp={reprocessImage}
                                            onTouchEnd={reprocessImage}
                                            className="w-full accent-indigo-600 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* 处理模式 */}
                            <div>
                                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 block">处理模式</label>
                                <select
                                    value={pixelationMode}
                                    onChange={(e) => {
                                        setPixelationMode(e.target.value as PixelationMode);
                                        setTimeout(reprocessImage, 100);
                                    }}
                                    className="w-full bg-gray-50 dark:bg-gray-700 border-none rounded-xl p-3 text-sm font-bold text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-indigo-500"
                                >
                                    <option value={PixelationMode.Dominant}>卡通 (主色)</option>
                                    <option value={PixelationMode.Average}>写实 (渐变)</option>
                                </select>
                            </div>

                            <button
                                onClick={handleDownload}
                                disabled={!mappedPixelData}
                                className="w-full py-4 rounded-2xl font-black shadow-xl hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed text-white"
                                style={{ background: mappedPixelData ? 'linear-gradient(to right, #6366f1, #8b5cf6)' : '#9ca3af' }}
                            >
                                更新并下载
                            </button>
                        </div>
                    </aside>
                </main>
            </div>

            {/* 处理方式弹窗 */}
            {isUploadDialogOpen && (
                <div className="fixed inset-0 z-110 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-6">
                    <div className="bg-white dark:bg-gray-800 rounded-3xl max-w-sm w-full p-6 md:p-8 shadow-2xl scale-95 transition-transform duration-300">
                        <h3 className="text-lg font-black text-center mb-6 text-gray-900 dark:text-white">处理方式</h3>
                        <div className="space-y-4">
                            <button
                                onClick={() => submitTask('ai')}
                                className="w-full p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 border-2 border-indigo-100 dark:border-indigo-800 hover:border-indigo-500 dark:hover:border-indigo-600 text-left group transition-all"
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <span className="font-black text-indigo-950 dark:text-indigo-200 text-sm">AI 智能简化</span>
                                    <span className="bg-indigo-600 text-white text-[9px] px-2 py-0.5 rounded font-bold uppercase">1 额度</span>
                                </div>
                                <p className="text-[10px] text-indigo-600/70 dark:text-indigo-400/70">自动卡通化，合并杂色，适合零基础制作。</p>
                            </button>
                            <button
                                onClick={() => submitTask('direct')}
                                className="w-full p-4 rounded-2xl bg-gray-50 dark:bg-gray-700 border-2 border-transparent hover:border-gray-300 dark:hover:border-gray-600 text-left transition-all"
                            >
                                <div className="flex items-center justify-between mb-1">
                                    <span className="font-black text-gray-800 dark:text-gray-200 text-sm">直接生成拼豆</span>
                                    <span className="bg-gray-200 dark:bg-gray-600 text-gray-500 dark:text-gray-400 text-[9px] px-2 py-0.5 rounded font-bold uppercase">免费</span>
                                </div>
                                <p className="text-[10px] text-gray-400">保留细节，手动在编辑器中调整参数。</p>
                            </button>
                            <button
                                onClick={() => {
                                    setIsUploadDialogOpen(false);
                                    setPendingFile(null);
                                }}
                                className="w-full text-xs text-gray-400 font-bold py-2 mt-2 hover:text-gray-600 dark:hover:text-gray-200"
                            >
                                取消
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/jpeg,image/jpg,image/png,.csv"
                onChange={handleFileChange}
            />

            {/* Tooltip */}
            {tooltipData && (
                <GridTooltip
                    tooltipData={tooltipData}
                    selectedColorSystem={selectedColorSystem}
                />
            )}

            {/* 自定义样式 */}
            <style jsx>{`
        .slider-thumb::-webkit-slider-thumb {
          appearance: none;
          width: 18px;
          height: 18px;
          background: #3b82f6;
          border-radius: 50%;
          cursor: pointer;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }

        .slider-thumb::-moz-range-thumb {
          width: 18px;
          height: 18px;
          background: #3b82f6;
          border-radius: 50%;
          cursor: pointer;
          border: none;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }
      `}</style>
        </div>
    );
}
