import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 更新邀请码
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    const { id } = await params
    const codeId = parseInt(id)
    const { isActive, totalQuota, note } = await request.json()

    // 检查权限
    const code = await prisma.accessCode.findUnique({
      where: { id: codeId },
    })

    if (!code) {
      return NextResponse.json({ error: '邀请码不存在' }, { status: 404 })
    }

    const isSystemAdmin = session.role === 'SYSTEM_ADMIN'
    if (!isSystemAdmin && code.adminId !== session.id) {
      return NextResponse.json({ error: '无权限' }, { status: 403 })
    }

    const updated = await prisma.accessCode.update({
      where: { id: codeId },
      data: {
        ...(isActive !== undefined && { isActive }),
        ...(totalQuota !== undefined && { totalQuota }),
        ...(note !== undefined && { note }),
      },
    })

    return NextResponse.json({ success: true, code: updated })
  } catch (error) {
    console.error('Update code error:', error)
    return NextResponse.json({ error: '更新邀请码失败' }, { status: 500 })
  }
}

// 删除邀请码
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    const { id } = await params
    const codeId = parseInt(id)

    // 检查权限
    const code = await prisma.accessCode.findUnique({
      where: { id: codeId },
    })

    if (!code) {
      return NextResponse.json({ error: '邀请码不存在' }, { status: 404 })
    }

    const isSystemAdmin = session.role === 'SYSTEM_ADMIN'
    if (!isSystemAdmin && code.adminId !== session.id) {
      return NextResponse.json({ error: '无权限' }, { status: 403 })
    }

    await prisma.accessCode.delete({
      where: { id: codeId },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Delete code error:', error)
    return NextResponse.json({ error: '删除邀请码失败' }, { status: 500 })
  }
}
