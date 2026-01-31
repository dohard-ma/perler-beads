'use client'

import { useState, useEffect } from 'react'

interface GenerationLog {
  id: number
  createdAt: string
  status: string
  ipAddress: string | null
  snapshotVersion: number
  code: {
    code: string
  }
  style: {
    name: string
  }
}

export default function LogsPage() {
  const [logs, setLogs] = useState<GenerationLog[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const pageSize = 20

  useEffect(() => {
    fetchLogs()
  }, [page])

  const fetchLogs = async () => {
    try {
      const res = await fetch(`/api/admin/logs?page=${page}&pageSize=${pageSize}`)
      const data = await res.json()
      setLogs(data.logs || [])
      setTotal(data.total || 0)
    } catch (error) {
      console.error('Failed to fetch logs:', error)
    } finally {
      setLoading(false)
    }
  }

  const exportCSV = () => {
    const headers = ['生成时间', '邀请码', '风格版本', '状态', 'IP地址']
    const rows = logs.map((log) => [
      new Date(log.createdAt).toLocaleString('zh-CN'),
      log.code.code,
      `${log.style.name} V${log.snapshotVersion}`,
      log.status,
      log.ipAddress || '-',
    ])

    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n')
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `logs_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">加载中...</div>
  }

  const totalPages = Math.ceil(total / pageSize)

  return (
    <div className="space-y-6">
      {/* 顶部操作栏 */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-wider">
            生成记录日志
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            共 {total} 条记录
          </p>
        </div>
        <button
          onClick={exportCSV}
          className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 bg-white hover:bg-slate-50 transition-colors"
        >
          导出 CSV
        </button>
      </div>

      {/* 日志列表 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-slate-200 text-xs">
          <thead className="bg-slate-50/50">
            <tr>
              <th className="px-6 py-4 text-left font-black text-slate-400 uppercase tracking-widest">
                生成时间
              </th>
              <th className="px-6 py-4 text-left font-black text-slate-400 uppercase tracking-widest">
                邀请码
              </th>
              <th className="px-6 py-4 text-left font-black text-slate-400 uppercase tracking-widest">
                风格版本
              </th>
              <th className="px-6 py-4 text-left font-black text-slate-400 uppercase tracking-widest">
                状态
              </th>
              <th className="px-6 py-4 text-right font-black text-slate-400 uppercase tracking-widest">
                归因 IP
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 text-slate-600">
                  {new Date(log.createdAt).toLocaleString('zh-CN')}
                </td>
                <td className="px-6 py-4 font-mono font-bold text-indigo-600">
                  {log.code.code}
                </td>
                <td className="px-6 py-4 font-bold text-slate-700">
                  {log.style.name} V{log.snapshotVersion}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`px-2 py-0.5 rounded font-black text-[10px] uppercase ${
                      log.status === 'SUCCESS'
                        ? 'bg-green-50 text-green-600'
                        : log.status === 'FAILED'
                        ? 'bg-red-50 text-red-600'
                        : 'bg-yellow-50 text-yellow-600'
                    }`}
                  >
                    {log.status}
                  </span>
                </td>
                <td className="px-6 py-4 text-right text-slate-400">
                  {log.ipAddress || '-'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 分页 */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center space-x-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
          >
            上一页
          </button>
          <span className="text-xs text-slate-500">
            {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
            className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50"
          >
            下一页
          </button>
        </div>
      )}
    </div>
  )
}
