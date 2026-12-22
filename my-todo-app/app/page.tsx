'use client'

import Header from '@/components/Header'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

type Company = {
  id: number
  name: string
  status: string
  priority: number
  industry: string
  mypage_url: string
  login_id: string
  email_domain: string
}

const STATUS_OPTIONS = [
  '興味あり',
  'ES作成中',
  '書類選考待ち',
  '一次面接',
  '二次面接',
  '最終面接',
  '内定',
  'お見送り',
]

export default function Home() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  // 企業一覧データ
  const [companies, setCompanies] = useState<Company[]>([])

  // 絞り込み・検索用
  const [searchQuery, setSearchQuery] = useState('')
  const [filterStatus, setFilterStatus] = useState('すべて')
  const [filterPriority, setFilterPriority] = useState(0) // 0 = すべて

  // 新規企業追加フォーム用
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [status, setStatus] = useState('興味あり')
  const [priority, setPriority] = useState(3)
  const [industry, setIndustry] = useState('')
  const [mypageUrl, setMypageUrl] = useState('')
  const [loginId, setLoginId] = useState('')

  // 1. ログインチェックとデータ取得
  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }
      setUser(session.user)
      await fetchCompanies()
      setLoading(false)
    }
    init()
  }, [router])

  const fetchCompanies = async () => {
    const { data, error } = await supabase
      .from('companies')
      .select('*')
      .order('priority', { ascending: false })
      .order('created_at', { ascending: false })

    if (!error && data) {
      setCompanies(data)
    }
  }

  // 2. 新規企業を追加する
  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !user) return

    const { error } = await supabase.from('companies').insert([
      {
        user_id: user.id, // RLSを通過するために自分のuser_idを必ず入れる
        name,
        status,
        priority: Number(priority),
        industry,
        mypage_url: mypageUrl,
        login_id: loginId,
      },
    ])

    if (error) {
      alert('登録エラー: ' + error.message)
    } else {
      setName('')
      setStatus('興味あり')
      setPriority(3)
      setIndustry('')
      setMypageUrl('')
      setLoginId('')
      setShowForm(false)
      fetchCompanies()
    }
  }

  // 3. 絞り込み後の企業リスト
  const filteredCompanies = companies.filter((c) => {
    const matchName =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.industry.toLowerCase().includes(searchQuery.toLowerCase())
    const matchStatus = filterStatus === 'すべて' || c.status === filterStatus
    const matchPriority = filterPriority === 0 || c.priority >= filterPriority
    return matchName && matchStatus && matchPriority
  })

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  if (loading) {
    return <p className="text-center mt-10">読み込み中...</p>
  }

  return (
    <main className="max-w-5xl mx-auto p-6">
      <Header userEmail={user?.email} />

      {/* アクション＆絞り込みバー */}
      <div className="flex flex-wrap gap-3 items-center justify-between mb-6 bg-gray-50 p-4 rounded-lg">
        <div className="flex flex-wrap gap-3 items-center">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="企業名・業界で検索..."
            className="border p-2 rounded bg-white text-sm"
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border p-2 rounded bg-white text-sm"
          >
            <option value="すべて">ステータス: すべて</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(Number(e.target.value))}
            className="border p-2 rounded bg-white text-sm"
          >
            <option value={0}>志望度: すべて</option>
            <option value={5}>★5 のみ</option>
            <option value={4}>★4 以上</option>
            <option value={3}>★3 以上</option>
          </select>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-blue-600 text-white px-4 py-2 rounded font-bold text-sm hover:bg-blue-700"
        >
          {showForm ? 'フォームを閉じる' : '＋ 企業を追加'}
        </button>
      </div>

      {/* 新規企業追加フォーム */}
      {showForm && (
        <form
          onSubmit={handleAddCompany}
          className="bg-white border p-5 rounded-lg mb-6 shadow-sm space-y-4"
        >
          <h2 className="font-bold text-lg">新しい企業を登録</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">企業名 *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="例: 株式会社〇〇"
                className="w-full border p-2 rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">業界タグ</label>
              <input
                type="text"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="例: IT / エンタメ"
                className="w-full border p-2 rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">選考ステータス</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border p-2 rounded"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">志望度 (1〜5)</label>
              <select
                value={priority}
                onChange={(e) => setPriority(Number(e.target.value))}
                className="w-full border p-2 rounded"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>{'★'.repeat(n)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">マイページURL</label>
              <input
                type="url"
                value={mypageUrl}
                onChange={(e) => setMypageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full border p-2 rounded"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">ログインIDメモ</label>
              <input
                type="text"
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="例: 28sotsu_xxx"
                className="w-full border p-2 rounded"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="bg-green-600 text-white px-6 py-2 rounded font-bold hover:bg-green-700"
            >
              保存する
            </button>
          </div>
        </form>
      )}

      {/* 企業一覧グリッド */}
      {filteredCompanies.length === 0 ? (
        <p className="text-center text-gray-500 py-10">
          企業が見つかりません。「＋ 企業を追加」から登録してみてください。
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCompanies.map((company) => (
            <Link
              key={company.id}
              href={`/companies/${company.id}`}
              className="block border rounded-lg p-4 bg-white hover:shadow-md transition"
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold px-2 py-1 rounded bg-blue-100 text-blue-800">
                  {company.status}
                </span>
                <span className="text-yellow-500 text-sm">
                  {'★'.repeat(company.priority)}
                </span>
              </div>
              <h3 className="font-bold text-lg mb-1">{company.name}</h3>
              {company.industry && (
                <p className="text-xs text-gray-500 mb-2">#{company.industry}</p>
              )}
              <p className="text-xs text-blue-600 mt-3">
                詳細・ES・予定を見る →
              </p>
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}
//