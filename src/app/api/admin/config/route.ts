import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession, isSystemAdmin } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 获取系统配置
export async function GET(request: NextRequest) {
  try {
    const session = await getAdminSession()
    if (!session || !isSystemAdmin(session)) {
      return NextResponse.json({ error: '无权限' }, { status: 403 })
    }

    const configs = await prisma.systemConfig.findMany()

    return NextResponse.json({ configs })
  } catch (error) {
    console.error('Get config error:', error)
    return NextResponse.json({ error: '获取配置失败' }, { status: 500 })
  }
}

// 批量更新系统配置
export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession()
    if (!session || !isSystemAdmin(session)) {
      return NextResponse.json({ error: '无权限' }, { status: 403 })
    }

    const { configs } = await request.json()

    if (!Array.isArray(configs)) {
      return NextResponse.json({ error: '参数错误' }, { status: 400 })
    }

    // 批量更新或创建配置
    await Promise.all(
      configs.map(({ key, value }: { key: string; value: string }) =>
        prisma.systemConfig.upsert({
          where: { key },
          update: { value },
          create: { key, value },
        })
      )
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Update config error:', error)
    return NextResponse.json({ error: '更新配置失败' }, { status: 500 })
  }
}
