'use client'

import Header from '@/components/Header'
import { useEffect, useState, Suspense } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

type Company = {
  id: number
  name: string
  status: string
  priority: number
  industry: string
  mypage_url: string
  login_id: string
}

type EventItem = {
  id: number
  title: string
  type: string
  start_at: string
  is_done: boolean
}

type EsEntry = {
  id: number
  question: string
  answer: string
  char_limit: number
}

type EsTemplate = {
  id: number
  title: string
  question: string
  answer: string
  char_limit: number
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

function CompanyDetailContent() {
  const params = useParams()
  const router = useRouter()
  const companyId = Number(params.id)

  const [userId, setUserId] = useState<string | null>(null)
  const [company, setCompany] = useState<Company | null>(null)
  const [events, setEvents] = useState<EventItem[]>([])
  const [esEntries, setEsEntries] = useState<EsEntry[]>([])
  const [templates, setTemplates] = useState<EsTemplate[]>([])
  const [loading, setLoading] = useState(true)

  // 予定追加フォーム用
  const [eventTitle, setEventTitle] = useState('')
  const [eventType, setEventType] = useState('ES締切')
  const [eventStartAt, setEventStartAt] = useState('')

  // ES追加フォーム用
  const [esQuestion, setEsQuestion] = useState('')
  const [esAnswer, setEsAnswer] = useState('')
  const [esCharLimit, setEsCharLimit] = useState(400)

  const fetchAllData = async () => {
    const [compRes, evRes, esRes, tmplRes] = await Promise.all([
      supabase.from('companies').select('*').eq('id', companyId).single(),
      supabase
        .from('events')
        .select('*')
        .eq('company_id', companyId)
        .order('start_at', { ascending: true }),
      supabase
        .from('es_entries')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false }),
      supabase.from('es_templates').select('*').order('created_at', { ascending: false }),
    ])

    if (compRes.data) setCompany(compRes.data)
    if (evRes.data) setEvents(evRes.data)
    if (esRes.data) setEsEntries(esRes.data)
    if (tmplRes.data) setTemplates(tmplRes.data)
  }

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }
      setUserId(session.user.id)
      await fetchAllData()
      setLoading(false)
    }
    init()
  }, [companyId, router])

  // ステータス更新
  const handleStatusChange = async (newStatus: string) => {
    if (!company) return
    const { error } = await supabase
      .from('companies')
      .update({ status: newStatus })
      .eq('id', company.id)
    if (!error) {
      setCompany({ ...company, status: newStatus })
    }
  }

  // 企業削除
  const handleDeleteCompany = async () => {
    if (!confirm('この企業と紐づく予定・ESをすべて削除しますか？')) return
    const { error } = await supabase.from('companies').delete().eq('id', companyId)
    if (!error) router.push('/')
  }

  // 予定追加
  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!eventTitle || !eventStartAt || !userId) return

    const { error } = await supabase.from('events').insert([
      {
        user_id: userId,
        company_id: companyId,
        title: eventTitle,
        type: eventType,
        start_at: new Date(eventStartAt).toISOString(),
      },
    ])
    if (error) {
      alert('予定エラー: ' + error.message)
    } else {
      setEventTitle('')
      setEventStartAt('')
      fetchAllData()
    }
  }

  // 予定完了切り替え
  const toggleEventDone = async (ev: EventItem) => {
    await supabase.from('events').update({ is_done: !ev.is_done }).eq('id', ev.id)
    fetchAllData()
  }

  // 予定削除
  const deleteEvent = async (id: number) => {
    await supabase.from('events').delete().eq('id', id)
    fetchAllData()
  }

  // ES追加
  const handleAddEs = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!esQuestion || !userId) return

    const { error } = await supabase.from('es_entries').insert([
      {
        user_id: userId,
        company_id: companyId,
        question: esQuestion,
        answer: esAnswer,
        char_limit: Number(esCharLimit),
      },
    ])
    if (error) {
      alert('ES保存エラー: ' + error.message)
    } else {
      setEsQuestion('')
      setEsAnswer('')
      fetchAllData()
    }
  }

  // テンプレートをES入力欄にコピー
  const applyTemplate = (tmpl: EsTemplate) => {
    setEsQuestion(tmpl.question)
    setEsAnswer(tmpl.answer)
    setEsCharLimit(tmpl.char_limit)
  }

  // ES削除
  const deleteEs = async (id: number) => {
    await supabase.from('es_entries').delete().eq('id', id)
    fetchAllData()
  }

  if (loading) return <p className="text-center mt-10">読み込み中...</p>
  if (!company) return <p className="text-center mt-10">企業が見つかりませんでした。</p>

  return (
    <main className="max-w-5xl mx-auto p-6 space-y-8">
        <Header/>

      {/* 企業基本情報 */}
      <section className="bg-white border rounded-lg p-6 shadow-sm">
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold">{company.name}</h1>
              <span className="text-yellow-500">{'★'.repeat(company.priority)}</span>
            </div>
            {company.industry && (
              <p className="text-sm text-gray-500">#{company.industry}</p>
            )}
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1">選考ステータス</label>
            <select
              value={company.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="border p-2 rounded font-bold text-sm bg-blue-50 text-blue-800"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500">マイページURL：</span>
            {company.mypage_url ? (
              <a
                href={company.mypage_url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 underline break-all"
              >
                {company.mypage_url}
              </a>
            ) : (
              <span className="text-gray-400">未登録</span>
            )}
          </div>
          <div>
            <span className="text-gray-500">ログインIDメモ：</span>
            <span>{company.login_id || '未登録'}</span>
          </div>
        </div>
      </section>

      {/* 予定・締切管理 */}
      <section className="bg-white border rounded-lg p-6 shadow-sm">
        <h2 className="text-xl font-bold mb-4">予定・ES締切</h2>
        <form onSubmit={handleAddEvent} className="flex flex-wrap gap-3 mb-6">
          <input
            type="text"
            required
            value={eventTitle}
            onChange={(e) => setEventTitle(e.target.value)}
            placeholder="例: ES提出 / 一次面接"
            className="border p-2 rounded flex-1 min-w-[180px] text-sm"
          />
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="border p-2 rounded text-sm"
          >
            <option value="ES締切">ES締切</option>
            <option value="面接">面接</option>
            <option value="説明会">説明会</option>
            <option value="その他">その他</option>
          </select>
          <input
            type="datetime-local"
            required
            value={eventStartAt}
            onChange={(e) => setEventStartAt(e.target.value)}
            className="border p-2 rounded text-sm"
          />
          <button
            type="submit"
            className="bg-blue-600 text-white px-4 py-2 rounded text-sm font-bold"
          >
            追加
          </button>
        </form>

        {events.length === 0 ? (
          <p className="text-sm text-gray-500">まだ予定はありません。</p>
        ) : (
          <ul className="space-y-2">
            {events.map((ev) => (
              <li
                key={ev.id}
                className={`flex justify-between items-center p-3 border rounded ${
                  ev.is_done ? 'bg-gray-50 opacity-60' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={ev.is_done}
                    onChange={() => toggleEventDone(ev)}
                  />
                  <div>
                    <span className="text-xs font-bold px-2 py-0.5 rounded bg-gray-200 mr-2">
                      {ev.type}
                    </span>
                    <span className={ev.is_done ? 'line-through font-medium' : 'font-medium'}>
                      {ev.title}
                    </span>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {new Date(ev.start_at).toLocaleString('ja-JP')}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => deleteEvent(ev.id)}
                  className="text-xs text-red-500 hover:underline"
                >
                  削除
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ES内容管理 */}
      <section className="bg-white border rounded-lg p-6 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">ES管理（質問別）</h2>
          {templates.length > 0 && (
            <select
              onChange={(e) => {
                const found = templates.find((t) => t.id === Number(e.target.value))
                if (found) applyTemplate(found)
              }}
              defaultValue=""
              className="border p-1.5 rounded text-sm bg-gray-50"
            >
              <option value="" disabled>
                テンプレートから読み込む...
              </option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          )}
        </div>

        <form onSubmit={handleAddEs} className="space-y-3 mb-8 bg-gray-50 p-4 rounded">
          <div className="flex flex-wrap gap-3">
            <input
              type="text"
              required
              value={esQuestion}
              onChange={(e) => setEsQuestion(e.target.value)}
              placeholder="設問（例: 学生時代に力を入れたこと）"
              className="border p-2 rounded flex-1 text-sm bg-white"
            />
            <div className="flex items-center gap-2 text-sm">
              <span>文字数制限:</span>
              <input
                type="number"
                value={esCharLimit}
                onChange={(e) => setEsCharLimit(Number(e.target.value))}
                className="border p-2 rounded w-20 bg-white"
              />
            </div>
          </div>
          <textarea
            value={esAnswer}
            onChange={(e) => setEsAnswer(e.target.value)}
            rows={4}
            placeholder="回答を入力..."
            className="w-full border p-2 rounded text-sm bg-white"
          />
          <div className="flex justify-between items-center">
            <span
              className={`text-sm font-medium ${
                esAnswer.length > esCharLimit ? 'text-red-600' : 'text-gray-600'
              }`}
            >
              現在 {esAnswer.length} / {esCharLimit} 文字
            </span>
            <button
              type="submit"
              className="bg-green-600 text-white px-5 py-2 rounded text-sm font-bold"
            >
              ESを保存
            </button>
          </div>
        </form>

        <div className="space-y-4">
          {esEntries.map((entry) => (
            <div key={entry.id} className="border rounded p-4">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-bold">{entry.question}</h3>
                <button
                  onClick={() => deleteEs(entry.id)}
                  className="text-xs text-red-500 hover:underline"
                >
                  削除
                </button>
              </div>
              <p className="text-sm whitespace-pre-wrap text-gray-800 mb-2">
                {entry.answer}
              </p>
              <p className="text-xs text-gray-500 text-right">
                {entry.answer.length} / {entry.char_limit} 文字
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}

export default function CompanyDetailPage() {
  return (
    <Suspense fallback={<p className="text-center mt-10">読み込み中...</p>}>
      <CompanyDetailContent />
    </Suspense>
  )
}