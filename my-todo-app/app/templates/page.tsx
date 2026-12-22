'use client'

import Header from '@/components/Header'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

type EsTemplate = {
  id: number
  title: string
  question: string
  answer: string
  char_limit: number
}

export default function TemplatesPage() {
  const router = useRouter()
  const [userId, setUserId] = useState<string | null>(null)
  const [templates, setTemplates] = useState<EsTemplate[]>([])
  const [loading, setLoading] = useState(true)

  const [title, setTitle] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [charLimit, setCharLimit] = useState(400)

  const fetchTemplates = async () => {
    const { data } = await supabase
      .from('es_templates')
      .select('*')
      .order('created_at', { ascending: false })
    if (data) setTemplates(data)
  }

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }
      setUserId(session.user.id)
      await fetchTemplates()
      setLoading(false)
    }
    init()
  }, [router])

  const handleAddTemplate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title || !question || !userId) return

    const { error } = await supabase.from('es_templates').insert([
      {
        user_id: userId,
        title,
        question,
        answer,
        char_limit: Number(charLimit),
      },
    ])

    if (error) {
      alert('保存エラー: ' + error.message)
    } else {
      setTitle('')
      setQuestion('')
      setAnswer('')
      setCharLimit(400)
      fetchTemplates()
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('このテンプレートを削除しますか？')) return
    await supabase.from('es_templates').delete().eq('id', id)
    fetchTemplates()
  }

  if (loading) return <p className="text-center mt-10">読み込み中...</p>

  return (
    <main className="max-w-5xl mx-auto p-6">
      <Header/>

      <section className="bg-white border rounded-lg p-6 shadow-sm mb-8">
        <h2 className="text-lg font-bold mb-4">新しいテンプレートを作成</h2>
        <form onSubmit={handleAddTemplate} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="管理名（例: ガクチカ400字）"
              className="border p-2 rounded text-sm"
            />
            <input
              type="text"
              required
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="設問（例: 学生時代に力を入れたこと）"
              className="border p-2 rounded text-sm md:col-span-2"
            />
          </div>
          <textarea
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            rows={4}
            placeholder="使い回すベース文章を入力..."
            className="w-full border p-2 rounded text-sm"
          />
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2 text-sm">
              <span>文字数制限:</span>
              <input
                type="number"
                value={charLimit}
                onChange={(e) => setCharLimit(Number(e.target.value))}
                className="border p-1.5 rounded w-20"
              />
              <span
                className={
                  answer.length > charLimit ? 'text-red-600 font-bold' : 'text-gray-600'
                }
              >
                現在 {answer.length} / {charLimit} 文字
              </span>
            </div>
            <button
              type="submit"
              className="bg-blue-600 text-white px-5 py-2 rounded text-sm font-bold"
            >
              テンプレートを保存
            </button>
          </div>
        </form>
      </section>

      <div className="space-y-4">
        {templates.length === 0 ? (
          <p className="text-center text-gray-500 py-8">
            テンプレートはまだありません。
          </p>
        ) : (
          templates.map((t) => (
            <div key={t.id} className="bg-white border rounded-lg p-5 shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <span className="text-xs font-bold bg-purple-100 text-purple-800 px-2 py-0.5 rounded mr-2">
                    {t.title}
                  </span>
                  <h3 className="font-bold mt-1">{t.question}</h3>
                </div>
                <button
                  onClick={() => handleDelete(t.id)}
                  className="text-xs text-red-500 hover:underline"
                >
                  削除
                </button>
              </div>
              <p className="text-sm whitespace-pre-wrap text-gray-800 mt-2">
                {t.answer}
              </p>
              <p className="text-xs text-gray-500 text-right mt-2">
                {t.answer.length} / {t.char_limit} 文字
              </p>
            </div>
          ))
        )}
      </div>
    </main>
  )
}