import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession, isSystemAdmin, hashPassword } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 重置推广员密码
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
    const promoterId = parseInt(id)
    const { password } = await request.json()

    if (!password) {
      return NextResponse.json({ error: '密码不能为空' }, { status: 400 })
    }

    const passwordHash = await hashPassword(password)

    await prisma.admin.update({
      where: { id: promoterId },
      data: { passwordHash },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Reset password error:', error)
    return NextResponse.json({ error: '重置密码失败' }, { status: 500 })
  }
}
