'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

type Props = {
  userEmail?: string | null
}

export default function Header({ userEmail }: Props) {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const navClass = (path: string) =>
    `px-3.5 py-1.5 rounded-full text-sm font-medium transition ${
      pathname === path
        ? 'bg-sky-100 text-sky-700'
        : 'text-slate-600 hover:bg-slate-100'
    }`

  return (
    <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-200 mb-8">
      <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-4">
          {/* ここを押すとホーム(/)に戻る */}
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold text-slate-800 hover:text-sky-600 transition"
          >
            <span className="bg-sky-500 text-white w-8 h-8 rounded-xl flex items-center justify-center text-base shadow-sm">
              就
            </span>
            <span>就活管理</span>
          </Link>

          <nav className="flex items-center gap-1">
            <Link href="/" className={navClass('/')}>
              企業一覧
            </Link>
            <Link href="/calendar" className={navClass('/calendar')}>
              カレンダー
            </Link>
            <Link href="/templates" className={navClass('/templates')}>
              ESテンプレ
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {userEmail && (
            <span className="hidden sm:inline text-xs text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
              {userEmail}
            </span>
          )}
          <button
            onClick={handleLogout}
            className="text-xs font-medium text-slate-600 bg-slate-100 px-3 py-1.5 rounded-full hover:bg-slate-200 transition"
          >
            ログアウト
          </button>
        </div>
      </div>
    </header>
  )
}