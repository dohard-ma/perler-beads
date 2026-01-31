import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession, isSystemAdmin } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 更新推广员
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession()
    if (!session || !isSystemAdmin(session)) {
      return NextResponse.json({ error: '无权限' }, { status: 403 })
    }

    const { id } = await params
    const promoterId = parseInt(id)
    const { isActive, name } = await request.json()

    const promoter = await prisma.admin.update({
      where: { id: promoterId },
      data: {
        ...(isActive !== undefined && { isActive }),
        ...(name !== undefined && { name }),
      },
    })

    return NextResponse.json({ success: true, promoter })
  } catch (error) {
    console.error('Update promoter error:', error)
    return NextResponse.json({ error: '更新推广员失败' }, { status: 500 })
  }
}
