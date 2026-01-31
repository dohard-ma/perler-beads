import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession, isSystemAdmin } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 发布新版本
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession()
    if (!session || !isSystemAdmin(session)) {
      return NextResponse.json({ error: '无权限' }, { status: 403 })
    }

    const { id } = await params
    const styleId = parseInt(id)

    const style = await prisma.style.update({
      where: { id: styleId },
      data: {
        version: { increment: 1 },
      },
    })

    return NextResponse.json({ success: true, style })
  } catch (error) {
    console.error('Publish version error:', error)
    return NextResponse.json({ error: '发布版本失败' }, { status: 500 })
  }
}
