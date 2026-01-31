import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/auth'
import prisma from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getAdminSession()
    if (!session) {
      return NextResponse.json({ error: '未授权' }, { status: 401 })
    }

    const searchParams = request.nextUrl.searchParams
    const page = parseInt(searchParams.get('page') || '1')
    const pageSize = parseInt(searchParams.get('pageSize') || '20')

    const isSystemAdmin = session.role === 'SYSTEM_ADMIN'

    const where = isSystemAdmin
      ? {}
      : { code: { adminId: session.id } }

    const [logs, total] = await Promise.all([
      prisma.generationLog.findMany({
        where,
        include: {
          code: {
            select: { code: true },
          },
          style: {
            select: { name: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.generationLog.count({ where }),
    ])

    return NextResponse.json({ logs, total })
  } catch (error) {
    console.error('Get logs error:', error)
    return NextResponse.json({ error: '获取日志失败' }, { status: 500 })
  }
}
