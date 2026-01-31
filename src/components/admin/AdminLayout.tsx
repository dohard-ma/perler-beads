'use client'

import { useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { AdminSession } from '@/lib/auth'

interface AdminLayoutProps {
  children: React.ReactNode
  session: AdminSession
}

interface MenuItem {
  id: string
  label: string
  icon: string
  href: string
  adminOnly?: boolean
}

const menuItems: MenuItem[] = [
  { id: 'dashboard', label: '数据概览', icon: 'layout-dashboard', href: '/admin/dashboard' },
  { id: 'codes', label: '邀请码管理', icon: 'ticket', href: '/admin/codes' },
  { id: 'logs', label: '生成记录', icon: 'history', href: '/admin/logs' },
  { id: 'styles', label: '风格提示词配置', icon: 'palette', href: '/admin/styles', adminOnly: true },
  { id: 'promoters', label: '推广员管理', icon: 'users', href: '/admin/promoters', adminOnly: true },
  { id: 'config', label: '系统全局设置', icon: 'settings', href: '/admin/config', adminOnly: true },
]

export default function AdminLayout({ children, session }: AdminLayoutProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [showLogoutMenu, setShowLogoutMenu] = useState(false)

  const isSystemAdmin = session.role === 'SYSTEM_ADMIN'

  const filteredMenuItems = menuItems.filter(
    (item) => !item.adminOnly || isSystemAdmin
  )

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
      router.push('/admin/login')
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  const getPageTitle = () => {
    const item = menuItems.find((item) => pathname?.startsWith(item.href))
    return item?.label || '管理后台'
  }

  return (
    <div className="h-screen flex overflow-hidden bg-slate-50">
      {/* 左侧边栏 */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col flex-shrink-0">
        {/* Logo */}
        <div className="p-6 flex items-center space-x-2">
          <div className="bg-indigo-600 p-1.5 rounded-lg text-white">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"
              />
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-800">PixelBead</span>
        </div>

        {/* 菜单 */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          <p className="px-2 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            核心业务
          </p>

          {filteredMenuItems.map((item, index) => {
            const isActive = pathname?.startsWith(item.href)
            const isAdminSection = index >= 3

            return (
              <div key={item.id}>
                {isAdminSection && index === 3 && (
                  <p className="px-2 pt-6 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                    系统管理
                  </p>
                )}
                <button
                  onClick={() => router.push(item.href)}
                  className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-600 border-r-4 border-indigo-600'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon name={item.icon} />
                  <span>{item.label}</span>
                </button>
              </div>
            )
          })}
        </nav>

        {/* 用户信息 */}
        <div className="p-4 border-t border-slate-100">
          <div className="bg-slate-50 rounded-xl p-3 flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
              {session.name?.[0] || session.username[0].toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-900 truncate">
                {session.name || session.username}
              </p>
              <p className="text-[10px] text-slate-500 truncate">
                {session.role === 'SYSTEM_ADMIN' ? '系统管理员' : '推广员'}
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-slate-600"
              title="退出登录"
            >
              <Icon name="log-out" />
            </button>
          </div>
        </div>
      </aside>

      {/* 右侧主内容区 */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* 顶部状态栏 */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 flex-shrink-0">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest">
            {getPageTitle()}
          </h2>

          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-3">
              <span className="text-xs text-slate-500">
                {session.name || session.username}
              </span>
              <span className="px-2 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-bold rounded-md uppercase">
                {session.role === 'SYSTEM_ADMIN' ? 'Admin' : 'Promoter'}
              </span>
            </div>
          </div>
        </header>

        {/* 内容滚动区 */}
        <div className="flex-1 overflow-y-auto p-8">{children}</div>
      </main>
    </div>
  )
}

// 简单的图标组件
function Icon({ name }: { name: string }) {
  const icons: Record<string, JSX.Element> = {
    'layout-dashboard': (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
    ticket: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
      </svg>
    ),
    history: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    palette: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
      </svg>
    ),
    users: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
    settings: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
    'log-out': (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
      </svg>
    ),
  }

  return icons[name] || <div className="w-4 h-4" />
}
