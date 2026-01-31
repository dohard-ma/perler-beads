'use client'

import { useState, useEffect } from 'react'

interface Promoter {
  id: number
  username: string
  name: string | null
  isActive: boolean
  createdAt: string
  _count: {
    createdCodes: number
  }
}

export default function PromotersPage() {
  const [promoters, setPromoters] = useState<Promoter[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [formData, setFormData] = useState({ username: '', password: '', name: '' })

  useEffect(() => {
    fetchPromoters()
  }, [])

  const fetchPromoters = async () => {
    try {
      const res = await fetch('/api/admin/promoters')
      const data = await res.json()
      setPromoters(data.promoters || [])
    } catch (error) {
      console.error('Failed to fetch promoters:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/admin/promoters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (res.ok) {
        alert('推广员创建成功！')
        setShowModal(false)
        setFormData({ username: '', password: '', name: '' })
        fetchPromoters()
      } else {
        const data = await res.json()
        alert(data.error || '创建失败')
      }
    } catch (error) {
      console.error('Failed to create promoter:', error)
    }
  }

  const handleResetPassword = async (id: number, username: string) => {
    const newPassword = prompt(`为 ${username} 设置新密码：`)
    if (!newPassword) return

    try {
      const res = await fetch(`/api/admin/promoters/${id}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPassword }),
      })

      if (res.ok) {
        alert('密码重置成功！')
      }
    } catch (error) {
      console.error('Failed to reset password:', error)
    }
  }

  const handleToggleActive = async (id: number, isActive: boolean) => {
    const action = isActive ? '冻结' : '激活'
    if (!confirm(`确定要${action}该推广员吗？`)) return

    try {
      await fetch(`/api/admin/promoters/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !isActive }),
      })
      fetchPromoters()
    } catch (error) {
      console.error('Failed to toggle promoter:', error)
    }
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">加载中...</div>
  }

  return (
    <div className="space-y-6">
      {/* 顶部操作栏 */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-black text-slate-800">推广员管理</h3>
          <p className="text-xs text-slate-500 mt-1">管理推广员账号和权限</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-white border border-slate-200 text-slate-800 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-slate-50 transition-colors"
        >
          创建推广员账号
        </button>
      </div>

      {/* 推广员列表 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden text-sm">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50/50">
            <tr>
              <th className="px-6 py-4 text-left font-black text-slate-400 uppercase tracking-widest">
                推广员账号
              </th>
              <th className="px-6 py-4 text-left font-black text-slate-400 uppercase tracking-widest">
                姓名
              </th>
              <th className="px-6 py-4 text-center font-black text-slate-400 uppercase tracking-widest">
                发码总量
              </th>
              <th className="px-6 py-4 text-center font-black text-slate-400 uppercase tracking-widest">
                状态
              </th>
              <th className="px-6 py-4 text-right font-black text-slate-400 uppercase tracking-widest">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {promoters.map((promoter) => (
              <tr key={promoter.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 flex items-center space-x-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                    {promoter.username[0].toUpperCase()}
                  </div>
                  <span className="font-bold">{promoter.username}</span>
                </td>
                <td className="px-6 py-4 text-slate-600">{promoter.name || '-'}</td>
                <td className="px-6 py-4 text-center font-bold">
                  {promoter._count.createdCodes}
                </td>
                <td className="px-6 py-4 text-center">
                  <span
                    className={`px-2 py-1 text-[9px] font-black rounded-md uppercase ${
                      promoter.isActive
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {promoter.isActive ? 'Active' : 'Frozen'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right space-x-4">
                  <button
                    onClick={() => handleResetPassword(promoter.id, promoter.username)}
                    className="text-indigo-600 font-bold text-xs hover:underline"
                  >
                    重置密码
                  </button>
                  <button
                    onClick={() => handleToggleActive(promoter.id, promoter.isActive)}
                    className={`font-bold text-xs hover:underline ${
                      promoter.isActive ? 'text-red-500' : 'text-green-600'
                    }`}
                  >
                    {promoter.isActive ? '冻结' : '激活'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 创建推广员弹窗 */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-8 rounded-3xl max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-black text-slate-800 mb-6">创建推广员账号</h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                  用户名
                </label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                  密码
                </label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                  姓名（可选）
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none"
                />
              </div>
              <div className="flex space-x-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-slate-100 text-slate-600 py-3 rounded-xl font-bold hover:bg-slate-200"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700"
                >
                  创建
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
