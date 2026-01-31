import { getAdminSession } from '@/lib/auth'
import prisma from '@/lib/prisma'

export default async function DashboardPage() {
  const session = await getAdminSession()
  const isSystemAdmin = session?.role === 'SYSTEM_ADMIN'

  // 获取统计数据
  const stats = await getStats(session?.id, isSystemAdmin)

  return (
    <div className="space-y-6">
      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="今日生成"
          value={stats.todayGenerations}
          icon="image"
          color="indigo"
          trend="+12%"
        />
        <StatCard
          title="活跃邀请码"
          value={stats.activeCodes}
          icon="ticket"
          color="emerald"
          subtitle={`总计 ${stats.totalCodes} 个`}
        />
        {isSystemAdmin && (
          <>
            <StatCard
              title="总推广员"
              value={stats.totalPromoters}
              icon="users"
              color="purple"
            />
            <StatCard
              title="总生成量"
              value={stats.totalGenerations}
              icon="trending-up"
              color="amber"
            />
          </>
        )}
      </div>

      {/* 7日趋势图 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <h3 className="text-sm font-black text-slate-800 mb-6 uppercase tracking-wider">
          7日活跃趋势
        </h3>
        <div className="h-64 flex items-end space-x-3">
          {stats.weeklyTrend.map((value, index) => (
            <div
              key={index}
              className="flex-1 bg-indigo-600 rounded-lg shadow-lg shadow-indigo-100 transition-all hover:bg-indigo-700"
              style={{ height: `${(value / Math.max(...stats.weeklyTrend)) * 100}%` }}
              title={`${value} 次生成`}
            />
          ))}
        </div>
        <div className="flex justify-between mt-4 text-xs text-slate-400">
          <span>7天前</span>
          <span>今天</span>
        </div>
      </div>

      {/* 最近邀请码 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
            最近创建的邀请码
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200">
            <thead className="bg-slate-50/50">
              <tr>
                <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  邀请码
                </th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  创建时间
                </th>
                <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  额度
                </th>
                <th className="px-6 py-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  状态
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stats.recentCodes.map((code) => (
                <tr key={code.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4 font-mono text-sm font-bold text-indigo-600">
                    {code.code}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    {new Date(code.createdAt).toLocaleString('zh-CN')}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-xs font-black text-slate-700">
                        {code.usedQuota} / {code.totalQuota}
                      </span>
                      <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="bg-indigo-500 h-full transition-all"
                          style={{ width: `${(code.usedQuota / code.totalQuota) * 100}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span
                      className={`px-2 py-1 text-[9px] font-black rounded-md uppercase ${
                        code.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {code.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

async function getStats(adminId: number | undefined, isSystemAdmin: boolean) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // 今日生成量
  const todayGenerations = await prisma.generationLog.count({
    where: {
      createdAt: { gte: today },
      ...(isSystemAdmin ? {} : { code: { adminId } }),
    },
  })

  // 活跃邀请码数量
  const activeCodes = await prisma.accessCode.count({
    where: {
      isActive: true,
      usedQuota: { lt: prisma.accessCode.fields.totalQuota },
      ...(isSystemAdmin ? {} : { adminId }),
    },
  })

  // 总邀请码数量
  const totalCodes = await prisma.accessCode.count({
    where: isSystemAdmin ? {} : { adminId },
  })

  // 总推广员数量（仅系统管理员）
  const totalPromoters = isSystemAdmin
    ? await prisma.admin.count({ where: { role: 'PROMOTER' } })
    : 0

  // 总生成量
  const totalGenerations = await prisma.generationLog.count({
    where: isSystemAdmin ? {} : { code: { adminId } },
  })

  // 7日趋势
  const weeklyTrend = await Promise.all(
    Array.from({ length: 7 }, async (_, i) => {
      const date = new Date(today)
      date.setDate(date.getDate() - (6 - i))
      const nextDate = new Date(date)
      nextDate.setDate(nextDate.getDate() + 1)

      return await prisma.generationLog.count({
        where: {
          createdAt: { gte: date, lt: nextDate },
          ...(isSystemAdmin ? {} : { code: { adminId } }),
        },
      })
    })
  )

  // 最近邀请码
  const recentCodes = await prisma.accessCode.findMany({
    where: isSystemAdmin ? {} : { adminId },
    orderBy: { createdAt: 'desc' },
    take: 5,
    select: {
      id: true,
      code: true,
      totalQuota: true,
      usedQuota: true,
      isActive: true,
      createdAt: true,
    },
  })

  return {
    todayGenerations,
    activeCodes,
    totalCodes,
    totalPromoters,
    totalGenerations,
    weeklyTrend,
    recentCodes,
  }
}

function StatCard({
  title,
  value,
  icon,
  color,
  trend,
  subtitle,
}: {
  title: string
  value: number
  icon: string
  color: string
  trend?: string
  subtitle?: string
}) {
  const colorClasses: Record<string, string> = {
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    purple: 'bg-purple-50 text-purple-600',
    amber: 'bg-amber-50 text-amber-600',
  }

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs font-bold text-slate-400 uppercase">{title}</p>
          <p className="text-3xl font-black text-slate-800 mt-1">
            {value.toLocaleString()}
          </p>
        </div>
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </div>
      </div>
      {trend && (
        <p className="text-[10px] text-green-600 font-bold mt-4 flex items-center uppercase">
          ↑ {trend} 较昨日
        </p>
      )}
      {subtitle && (
        <p className="text-[10px] text-slate-400 font-bold mt-4 uppercase">{subtitle}</p>
      )}
    </div>
  )
}
