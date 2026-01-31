'use client'

import { useState, useEffect } from 'react'

interface Style {
  id: number
  name: string
  prompt: string
  negativePrompt: string | null
  version: number
  displayOrder: number
  isActive: boolean
}

export default function StylesPage() {
  const [styles, setStyles] = useState<Style[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    prompt: '',
    negativePrompt: '',
    displayOrder: 0,
  })

  useEffect(() => {
    fetchStyles()
  }, [])

  const fetchStyles = async () => {
    try {
      const res = await fetch('/api/admin/styles')
      const data = await res.json()
      setStyles(data.styles || [])
    } catch (error) {
      console.error('Failed to fetch styles:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (styleId: number) => {
    try {
      const res = await fetch(`/api/admin/styles/${styleId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (res.ok) {
        fetchStyles()
        setEditingId(null)
      }
    } catch (error) {
      console.error('Failed to update style:', error)
    }
  }

  const handlePublishVersion = async (styleId: number) => {
    if (!confirm('确定要发布新版本吗？版本号将 +1')) return

    try {
      const res = await fetch(`/api/admin/styles/${styleId}/publish`, {
        method: 'POST',
      })

      if (res.ok) {
        alert('新版本发布成功！')
        fetchStyles()
      }
    } catch (error) {
      console.error('Failed to publish version:', error)
    }
  }

  const handleToggleActive = async (styleId: number, isActive: boolean) => {
    try {
      await fetch(`/api/admin/styles/${styleId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !isActive }),
      })
      fetchStyles()
    } catch (error) {
      console.error('Failed to toggle style:', error)
    }
  }

  const startEdit = (style: Style) => {
    setEditingId(style.id)
    setFormData({
      name: style.name,
      prompt: style.prompt,
      negativePrompt: style.negativePrompt || '',
      displayOrder: style.displayOrder,
    })
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">加载中...</div>
  }

  return (
    <div className="space-y-6">
      {/* 顶部标题 */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-black text-slate-800">风格与提示词 (Prompts)</h3>
          <p className="text-xs text-slate-500 mt-1">管理 AI 生成风格的提示词配置</p>
        </div>
      </div>

      {/* 风格列表 */}
      <div className="grid grid-cols-1 gap-6">
        {styles.map((style) => {
          const isEditing = editingId === style.id

          return (
            <div
              key={style.id}
              className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm"
            >
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                    </svg>
                  </div>
                  <div>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="font-black text-slate-800 bg-slate-50 px-2 py-1 rounded"
                      />
                    ) : (
                      <h4 className="font-black text-slate-800">{style.name}</h4>
                    )}
                    <p className="text-[10px] text-slate-400 uppercase mt-0.5">
                      ID: #{style.id}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="bg-indigo-50 px-3 py-1 rounded-full text-indigo-700 text-[10px] font-black uppercase">
                    Version: {style.version}
                  </div>
                  <button
                    onClick={() => handlePublishVersion(style.id)}
                    className="text-xs font-black text-indigo-600 border-b-2 border-indigo-100 hover:border-indigo-600 transition-all"
                  >
                    发布新版本
                  </button>
                  <button
                    onClick={() => handleToggleActive(style.id, style.isActive)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      style.isActive
                        ? 'bg-green-100 text-green-600'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {style.isActive ? '已启用' : '已禁用'}
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Master Prompt (核心提示词)
                  </label>
                  <textarea
                    value={isEditing ? formData.prompt : style.prompt}
                    onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
                    readOnly={!isEditing}
                    className="w-full mt-2 p-4 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none min-h-[100px] text-slate-600"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Negative Prompt (负面提示词)
                  </label>
                  <textarea
                    value={isEditing ? formData.negativePrompt : style.negativePrompt || ''}
                    onChange={(e) => setFormData({ ...formData, negativePrompt: e.target.value })}
                    readOnly={!isEditing}
                    className="w-full mt-2 p-4 text-sm font-mono bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none min-h-[80px] text-slate-600"
                  />
                </div>

                <div className="flex justify-end pt-2 space-x-2">
                  {isEditing ? (
                    <>
                      <button
                        onClick={() => setEditingId(null)}
                        className="bg-white border border-slate-200 px-6 py-2 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50"
                      >
                        取消
                      </button>
                      <button
                        onClick={() => handleSave(style.id)}
                        className="bg-indigo-600 text-white px-6 py-2 rounded-xl text-sm font-bold hover:bg-indigo-700"
                      >
                        保存修改
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => startEdit(style)}
                      className="bg-white border border-slate-200 px-6 py-2 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50"
                    >
                      编辑配置
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
