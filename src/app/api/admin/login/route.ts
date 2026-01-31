import { NextRequest, NextResponse } from 'next/server'
import { validateAdminLogin, createToken, setAdminToken } from '@/lib/auth'

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json()

    if (!username || !password) {
      return NextResponse.json(
        { error: '用户名和密码不能为空' },
        { status: 400 }
      )
    }

    const admin = await validateAdminLogin(username, password)

    if (!admin) {
      return NextResponse.json(
        { error: '用户名或密码错误，或账号已被禁用' },
        { status: 401 }
      )
    }

    // 创建 Token
    const token = await createToken(admin)
    await setAdminToken(token)

    return NextResponse.json({
      success: true,
      admin: {
        id: admin.id,
        username: admin.username,
        role: admin.role,
        name: admin.name,
      },
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    )
  }
}
