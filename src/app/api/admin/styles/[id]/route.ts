import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession, isSystemAdmin } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 更新风格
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
    const styleId = parseInt(id)
    const { name, prompt, negativePrompt, displayOrder, isActive } = await request.json()

    const style = await prisma.style.update({
      where: { id: styleId },
      data: {
        ...(name !== undefined && { name }),
        ...(prompt !== undefined && { prompt }),
        ...(negativePrompt !== undefined && { negativePrompt }),
        ...(displayOrder !== undefined && { displayOrder }),
        ...(isActive !== undefined && { isActive }),
      },
    })

    return NextResponse.json({ success: true, style })
  } catch (error) {
    console.error('Update style error:', error)
    return NextResponse.json({ error: '更新风格失败' }, { status: 500 })
  }
}
