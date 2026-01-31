import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyToken } from './lib/auth'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // 管理后台路由保护
  if (pathname.startsWith('/admin')) {
    // 登录页面允许访问
    if (pathname === '/admin/login') {
      return NextResponse.next()
    }

    // 检查是否有管理员 token
    const token = request.cookies.get('admin_token')

    if (!token) {
      return NextResponse.redirect(new URL('/admin/login', request.url))
    }

    // 验证 token
    const session = await verifyToken(token.value)

    if (!session) {
      // Token 无效，清除 cookie 并重定向到登录页
      const response = NextResponse.redirect(new URL('/admin/login', request.url))
      response.cookies.delete('admin_token')
      return response
    }

    // 检查系统管理员权限（某些路由仅系统管理员可访问）
    const adminOnlyRoutes = ['/admin/styles', '/admin/promoters', '/admin/config']
    const isAdminOnlyRoute = adminOnlyRoutes.some((route) => pathname.startsWith(route))

    if (isAdminOnlyRoute && session.role !== 'SYSTEM_ADMIN') {
      // 非系统管理员访问受限路由，重定向到 dashboard
      return NextResponse.redirect(new URL('/admin/dashboard', request.url))
    }

    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    '/admin/:path*',
  ],
}
