import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession, isSystemAdmin } from '@/lib/auth'
import prisma from '@/lib/prisma'

// 获取风格列表
export async function GET(request: NextRequest) {
  try {
    const session = await getAdminSession()
    if (!session || !isSystemAdmin(session)) {
      return NextResponse.json({ error: '无权限' }, { status: 403 })
    }

    const styles = await prisma.style.findMany({
      orderBy: { displayOrder: 'asc' },
    })

    return NextResponse.json({ styles })
  } catch (error) {
    console.error('Get styles error:', error)
    return NextResponse.json({ error: '获取风格失败' }, { status: 500 })
  }
}

// 创建新风格
export async function POST(request: NextRequest) {
  try {
    const session = await getAdminSession()
    if (!session || !isSystemAdmin(session)) {
      return NextResponse.json({ error: '无权限' }, { status: 403 })
    }

    const { name, prompt, negativePrompt, displayOrder } = await request.json()

    const style = await prisma.style.create({
      data: {
        name,
        prompt,
        negativePrompt,
        displayOrder: displayOrder || 0,
      },
    })

    return NextResponse.json({ success: true, style })
  } catch (error) {
    console.error('Create style error:', error)
    return NextResponse.json({ error: '创建风格失败' }, { status: 500 })
  }
}
