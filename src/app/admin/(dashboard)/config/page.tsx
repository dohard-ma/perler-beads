'use client'

import { useState, useEffect } from 'react'

interface SystemConfig {
  key: string
  value: string
  description: string | null
}

export default function ConfigPage() {
  const [configs, setConfigs] = useState<Record<string, SystemConfig>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchConfigs()
  }, [])

  const fetchConfigs = async () => {
    try {
      const res = await fetch('/api/admin/config')
      const data = await res.json()

      // 转换为 key-value 对象
      const configMap: Record<string, SystemConfig> = {}
      data.configs?.forEach((config: SystemConfig) => {
        configMap[config.key] = config
      })
      setConfigs(configMap)
    } catch (error) {
      console.error('Failed to fetch configs:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      const updates = Object.values(configs).map((config) => ({
        key: config.key,
        value: config.value,
      }))

      const res = await fetch('/api/admin/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ configs: updates }),
      })

      if (res.ok) {
        alert('配置保存成功！')
      }
    } catch (error) {
      console.error('Failed to save configs:', error)
    } finally {
      setSaving(false)
    }
  }

  const updateConfig = (key: string, value: string) => {
    setConfigs((prev) => ({
      ...prev,
      [key]: { ...prev[key], value },
    }))
  }

  if (loading) {
    return <div className="text-center py-12 text-slate-500">加载中...</div>
  }

  return (
    <div className="space-y-6">
      <div className="max-w-xl bg-white p-8 rounded-2xl border border-slate-200 shadow-sm space-y-8">
        <h3 className="text-xl font-black text-slate-800 uppercase tracking-wider">
          全局策略配置
        </h3>

        <div className="space-y-6">
          {/* 静默截流时长 */}
          <div className="group">
            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
              静默截流时长 (秒)
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="number"
                value={configs['GLOBAL_WAIT_TIME']?.value || '10'}
                onChange={(e) => updateConfig('GLOBAL_WAIT_TIME', e.target.value)}
                className="w-32 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none font-bold"
                min="0"
              />
              <span className="text-xs text-slate-400 italic">
                强制生图任务之间的最小排队间隔
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-2">
              {configs['GLOBAL_WAIT_TIME']?.description}
            </p>
          </div>

          {/* 新邀请码默认额度 */}
          <div className="group">
            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
              新邀请码默认额度
            </label>
            <input
              type="number"
              value={configs['DEFAULT_CODE_QUOTA']?.value || '10'}
              onChange={(e) => updateConfig('DEFAULT_CODE_QUOTA', e.target.value)}
              className="w-32 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none font-bold"
              min="1"
            />
            <p className="text-[10px] text-slate-400 mt-2">
              {configs['DEFAULT_CODE_QUOTA']?.description || '生成新邀请码时的默认额度'}
            </p>
          </div>

          {/* 系统维护模式 */}
          <div className="group">
            <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
              系统维护模式
            </label>
            <select
              value={configs['MAINTENANCE_MODE']?.value || 'false'}
              onChange={(e) => updateConfig('MAINTENANCE_MODE', e.target.value)}
              className="w-48 p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none font-bold"
            >
              <option value="false">关闭</option>
              <option value="true">开启</option>
            </select>
            <p className="text-[10px] text-slate-400 mt-2">
              开启后，前端用户将无法生成新图片
            </p>
          </div>

          {/* API 配置 */}
          <div className="pt-6 border-t border-slate-100">
            <h4 className="text-sm font-black text-slate-700 mb-4 uppercase">AI API 配置</h4>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                  API Endpoint
                </label>
                <input
                  type="text"
                  value={configs['AI_API_ENDPOINT']?.value || ''}
                  onChange={(e) => updateConfig('AI_API_ENDPOINT', e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none font-mono text-sm"
                  placeholder="https://api.example.com/generate"
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                  API Key
                </label>
                <input
                  type="password"
                  value={configs['AI_API_KEY']?.value || ''}
                  onChange={(e) => updateConfig('AI_API_KEY', e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-100 outline-none font-mono text-sm"
                  placeholder="sk-..."
                />
              </div>
            </div>
          </div>
        </div>

        {/* 保存按钮 */}
        <div className="pt-6 border-t border-slate-100">
          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-indigo-600 text-white py-3 rounded-xl font-black shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? '保存中...' : '保存并立即生效'}
          </button>
        </div>
      </div>

      {/* 系统信息 */}
      <div className="max-w-xl bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h4 className="text-sm font-black text-slate-700 mb-4 uppercase">系统信息</h4>
        <div className="space-y-2 text-xs text-slate-600">
          <div className="flex justify-between">
            <span>系统版本</span>
            <span className="font-mono font-bold">v1.0.0</span>
          </div>
          <div className="flex justify-between">
            <span>数据库状态</span>
            <span className="text-green-600 font-bold">正常</span>
          </div>
          <div className="flex justify-between">
            <span>部署环境</span>
            <span className="font-mono font-bold">{process.env.NODE_ENV}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
