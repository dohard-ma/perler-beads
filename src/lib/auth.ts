/**
 * 管理员身份认证工具
 * 使用 JWT 进行会话管理
 */

import { SignJWT, jwtVerify } from 'jose'
import { cookies } from 'next/headers'
import bcrypt from 'bcryptjs'
import prisma from './prisma'

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
)

export interface AdminSession {
  id: number
  username: string
  role: 'SYSTEM_ADMIN' | 'PROMOTER'
  name: string | null
}

/**
 * 生成 JWT Token
 */
export async function createToken(admin: AdminSession): Promise<string> {
  return await new SignJWT({ admin })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .setIssuedAt()
    .sign(JWT_SECRET)
}

/**
 * 验证 JWT Token
 */
export async function verifyToken(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET)
    return payload.admin as AdminSession
  } catch {
    return null
  }
}

/**
 * 获取当前登录的管理员会话
 */
export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')

  if (!token) {
    return null
  }

  return await verifyToken(token.value)
}

/**
 * 设置管理员 Token Cookie
 */
export async function setAdminToken(token: string) {
  const cookieStore = await cookies()
  cookieStore.set('admin_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: '/',
  })
}

/**
 * 清除管理员 Token Cookie
 */
export async function clearAdminToken() {
  const cookieStore = await cookies()
  cookieStore.delete('admin_token')
}

/**
 * 验证管理员登录
 */
export async function validateAdminLogin(
  username: string,
  password: string
): Promise<AdminSession | null> {
  const admin = await prisma.admin.findUnique({
    where: { username },
  })

  if (!admin || !admin.isActive) {
    return null
  }

  const isValid = await bcrypt.compare(password, admin.passwordHash)
  if (!isValid) {
    return null
  }

  return {
    id: admin.id,
    username: admin.username,
    role: admin.role as 'SYSTEM_ADMIN' | 'PROMOTER',
    name: admin.name,
  }
}

/**
 * 检查是否为系统管理员
 */
export function isSystemAdmin(session: AdminSession | null): boolean {
  return session?.role === 'SYSTEM_ADMIN'
}

/**
 * 生成密码哈希
 */
export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10)
}
