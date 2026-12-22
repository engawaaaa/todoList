'use client'

import Header from '@/components/Header'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'

type EventWithCompany = {
  id: number
  title: string
  type: string
  start_at: string
  is_done: boolean
  company_id: number
  companies: { name: string } | null
}

export default function CalendarPage() {
  const router = useRouter()
  const [events, setEvents] = useState<EventWithCompany[]>([])
  const [loading, setLoading] = useState(true)
  const [currentDate, setCurrentDate] = useState<Date | null>(null)

  const fetchEvents = async () => {
    // リレーションを使って companies テーブルから企業名も一緒に取得！
    const { data } = await supabase
      .from('events')
      .select('*, companies(name)')
      .order('start_at', { ascending: true })

    if (data) {
      setEvents(data as unknown as EventWithCompany[])
    }
  }

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login')
        return
      }
      setCurrentDate(new Date()) // ← ここで現在日時を入れる！
      await fetchEvents()
      setLoading(false)
    }
    init()
  }, [router])
if (loading || !currentDate) return <p className="text-center mt-10">読み込み中...</p>

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth() // 0-11
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  
  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1))

  // その日の予定を取得
  const getEventsForDay = (day: number) => {
    return events.filter((ev) => {
      const d = new Date(ev.start_at)
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day
    })
  }

  if (loading) return <p className="text-center mt-10">読み込み中...</p>

  const daysArray = []
  for (let i = 0; i < firstDay; i++) daysArray.push(null)
  for (let d = 1; d <= daysInMonth; d++) daysArray.push(d)

  return (
    <main className="max-w-5xl mx-auto p-6">
      <Header/>

      {/* 月切り替え */}
      <div className="flex justify-between items-center mb-4">
        <button
          onClick={prevMonth}
          className="px-3 py-1 border rounded hover:bg-gray-100 text-sm"
        >
          ← 前月
        </button>
        <h2 className="text-xl font-bold">
          {year}年 {month + 1}月
        </h2>
        <button
          onClick={nextMonth}
          className="px-3 py-1 border rounded hover:bg-gray-100 text-sm"
        >
          翌月 →
        </button>
      </div>

      {/* カレンダー本体 */}
      <div className="grid grid-cols-7 border-t border-l bg-white mb-8">
        {['日', '月', '火', '水', '木', '金', '土'].map((w) => (
          <div
            key={w}
            className="text-center text-xs font-bold py-2 border-r border-b bg-gray-50"
          >
            {w}
          </div>
        ))}
        {daysArray.map((day, idx) => (
          <div
            key={idx}
            className="min-h-[100px] border-r border-b p-1 text-xs"
          >
            {day && (
              <>
                <div className="font-bold text-gray-600 mb-1">{day}</div>
                <div className="space-y-1">
                  {getEventsForDay(day).map((ev) => (
                    <Link
                      key={ev.id}
                      href={`/companies/${ev.company_id}`}
                      className={`block p-1 rounded truncate ${
                        ev.is_done
                          ? 'bg-gray-200 text-gray-500 line-through'
                          : ev.type === 'ES締切'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                      title={`${ev.companies?.name}: ${ev.title}`}
                    >
                      {ev.companies?.name} / {ev.title}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* 今後の予定リスト */}
      <section className="bg-white border rounded-lg p-6 shadow-sm">
        <h3 className="font-bold text-lg mb-4">全予定一覧（日時順）</h3>
        {events.length === 0 ? (
          <p className="text-sm text-gray-500">予定はまだ登録されていません。</p>
        ) : (
          <ul className="space-y-2">
            {events.map((ev) => (
              <li
                key={ev.id}
                className="flex flex-wrap justify-between items-center border p-3 rounded text-sm"
              >
                <div>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-gray-200 mr-2">
                    {ev.type}
                  </span>
                  <Link
                    href={`/companies/${ev.company_id}`}
                    className="font-bold text-blue-600 hover:underline mr-2"
                  >
                    {ev.companies?.name}
                  </Link>
                  <span className={ev.is_done ? 'line-through text-gray-400' : ''}>
                    {ev.title}
                  </span>
                </div>
                <span className="text-gray-500 text-xs">
                  {new Date(ev.start_at).toLocaleString('ja-JP')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}