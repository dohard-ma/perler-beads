/**
 * 邀请码生成工具
 * 使用排除易混淆字符的自定义字母表
 */

import { customAlphabet } from 'nanoid'

// 排除 0, O, I, 1, L 等易混淆字符
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

// 生成 10 位长度的邀请码
export const generateAccessCode = customAlphabet(alphabet, 10)
