import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession, isSystemAdmin, hashPassword } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 获取推广员列表
export async function GET(request: NextRequest) {
  try {
    const session = await getAdminSession()
    if (!session || !isSystemAdmin(session)) {
      return NextResponse.json({ error: '无权限' }, { status: 403 })
    }

    const promoters = await prisma.admin.findMany({
      where: { role: 'PROMOTER' },
      select: {
        id: true,
        username: true,
        name: true,
        isActive: true,
        createdAt: true,
        _count: {
          select: { createdCodes: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ promoters })
  } catch (error) {
    console.error('Get promoters error:', error)
    return NextResponse.json({ error: '获取推广员失败' }, { status: 500 })
  }
}

// 创建推广员
export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession()
    if (!session || !isSystemAdmin(session)) {
      return NextResponse.json({ error: '无权限' }, { status: 403 })
    }

    const { username, password, name } = await request.json()

    if (!username || !password) {
      return NextResponse.json({ error: '用户名和密码不能为空' }, { status: 400 })
    }

    // 检查用户名是否已存在
    const existing = await prisma.admin.findUnique({ where: { username } })
    if (existing) {
      return NextResponse.json({ error: '用户名已存在' }, { status: 400 })
    }

    const passwordHash = await hashPassword(password)

    const promoter = await prisma.admin.create({
      data: {
        username,
        passwordHash,
        name: name || null,
        role: 'PROMOTER',
      },
    })

    return NextResponse.json({ success: true, promoter })
  } catch (error) {
    console.error('Create promoter error:', error)
    return NextResponse.json({ error: '创建推广员失败' }, { status: 500 })
  }
}
