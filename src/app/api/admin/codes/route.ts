import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/auth'
import { generateAccessCode } from '@/lib/nanoid'
import prisma from '@/lib/prisma'

// 获取邀请码列表
export async function GET() {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    const isSystemAdmin = session.role === 'SYSTEM_ADMIN'

    const codes = await prisma.accessCode.findMany({
      where: isSystemAdmin ? {} : { adminId: session.id },
      include: {
        createdBy: {
          select: {
            name: true,
            username: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ codes })
  } catch (error) {
    console.error('Get codes error:', error)
    return NextResponse.json({ error: '获取邀请码失败' }, { status: 500 })
  }
}

// 生成新邀请码
export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    const { totalQuota = 10, note } = await request.json()

    // 生成唯一邀请码
    let code = generateAccessCode()
    let exists = await prisma.accessCode.findUnique({ where: { code } })

    // 如果重复，重新生成
    while (exists) {
      code = generateAccessCode()
      exists = await prisma.accessCode.findUnique({ where: { code } })
    }

    const newCode = await prisma.accessCode.create({
      data: {
        code,
        totalQuota,
        note,
        adminId: session.id,
      },
    })

    return NextResponse.json({ success: true, code: newCode.code })
  } catch (error) {
    console.error('Create code error:', error)
    return NextResponse.json({ error: '生成邀请码失败' }, { status: 500 })
  }
}
