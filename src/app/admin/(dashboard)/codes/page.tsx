'use client'

import { useState, useEffect } from 'react'

interface AccessCode {
  id: number
  code: string
  totalQuota: number
  usedQuota: number
  isActive: boolean
  note: string | null
  createdAt: string
  createdBy: {
    name: string | null
    username: string
  }
}

export default function CodesPage() {
  const [codes, setCodes] = useState<AccessCode[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showFormModal, setShowFormModal] = useState(false)
  const [newCode, setNewCode] = useState<string | null>(null)
  const [formData, setFormData] = useState({ totalQuota: 10, note: '' })

  useEffect(() => {
    fetchCodes()
  }, [])

  const fetchCodes = async () => {
    try {
      const res = await fetch('/api/admin/codes')
      const data = await res.json()
      setCodes(data.codes || [])
    } catch (error) {
      console.error('Failed to fetch codes:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateCode = async () => {
    try {
      const res = await fetch('/api/admin/codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await res.json()
      if (res.ok) {
        setNewCode(data.code)
        setShowModal(true)
        fetchCodes()
        setFormData({ totalQuota: 10, note: '' })
      }
    } catch (error) {
      console.error('Failed to generate code:', error)
    }
  }

  const handleToggleActive = async (id: number, isActive: boolean) => {
    try {
      await fetch(`/api/admin/codes/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !isActive }),
      })
      fetchCodes()
    } catch (error) {
      console.error('Failed to update code:', error)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个邀请码吗？')) return

    try {
      await fetch(`/api/admin/codes/${id}`, {
        method: 'DELETE',
      })
      fetchCodes()
    } catch (error) {
      console.error('Failed to delete code:', error)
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
          <h3 className="text-xl font-black text-slate-800">邀请码管理</h3>
          <p className="text-xs text-slate-500 mt-1">生成、分配并监控用户生图额度</p>
        </div>
        <button
          onClick={() => setShowFormModal(true)}
          className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100 flex items-center space-x-2 transition-all active:scale-95"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          <span>生成新邀请码</span>
        </button>
      </div>

      {/* 邀请码列表 */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="min-w-full divide-y divide-slate-200">
          <thead className="bg-slate-50/50">
            <tr>
              <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">
                邀请码
              </th>
              <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">
                归属推广员
              </th>
              <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">
                额度消耗
              </th>
              <th className="px-6 py-4 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">
                备注
              </th>
              <th className="px-6 py-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                状态
              </th>
              <th className="px-6 py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">
                操作
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {codes.map((code) => (
              <tr key={code.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-4 font-mono text-sm font-bold text-indigo-600">
                  {code.code}
                </td>
                <td className="px-6 py-4 text-xs font-medium text-slate-600">
                  {code.createdBy.name || code.createdBy.username}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center space-x-3">
                    <span className="text-xs font-black text-slate-700">
                      {code.usedQuota} / {code.totalQuota}
                    </span>
                    <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="bg-indigo-500 h-full transition-all"
                        style={{
                          width: `${(code.usedQuota / code.totalQuota) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-xs text-slate-500">
                  {code.note || '-'}
                </td>
                <td className="px-6 py-4 text-center">
                  <button
                    onClick={() => handleToggleActive(code.id, code.isActive)}
                    className={`px-2 py-1 text-[9px] font-black rounded-md uppercase ${
                      code.isActive
                        ? 'bg-green-100 text-green-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {code.isActive ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button
                    onClick={() => handleDelete(code.id)}
                    className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 成功弹窗 */}
      {showModal && newCode && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white p-10 rounded-3xl max-w-sm w-full shadow-2xl text-center transform scale-100 transition-transform duration-300">
            <div className="w-20 h-20 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center mx-auto mb-6 rotate-3">
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h3 className="text-2xl font-black text-slate-800 mb-2">生成成功</h3>
            <p className="text-xs text-slate-400 mb-8 font-medium">
              邀请码已自动关联至您的推广账号
            </p>
            <div className="bg-indigo-50 p-5 rounded-2xl font-mono text-3xl font-black text-indigo-600 mb-8 tracking-wider">
              {newCode}
            </div>
            <button
              onClick={() => setShowModal(false)}
              className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black hover:bg-black shadow-xl transition-all active:scale-95"
            >
              完成
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
