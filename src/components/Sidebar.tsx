'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  Compass,
  Sparkles,
  MessageSquare,
  Megaphone,
  ShieldCheck,
  Building2,
  LogOut,
} from 'lucide-react'

const departments = [
  { slug: 'general', name: 'General Info' },
  { slug: 'it', name: 'IT Department' },
  { slug: 'admin', name: 'Admin Department' },
  { slug: 'faculty', name: 'Faculty' },
  { slug: 'finance', name: 'Finance' },
]

export function Sidebar({
  userEmail,
  userRole,
}: {
  userEmail: string
  userRole: string
}) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const navClass = (href: string) =>
    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition ${
      pathname === href
        ? 'bg-blue-600/20 text-blue-400 font-medium'
        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
    }`

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-screen shrink-0">
      <div className="p-5 border-b border-slate-800 flex items-center gap-2.5">
        <Compass className="w-6 h-6 text-blue-400" />
        <span className="font-bold text-white tracking-tight">Belgium Compass</span>
      </div>

      <nav className="flex-1 overflow-y-auto p-4 space-y-6">
        <div className="space-y-1">
          <Link href="/" className={navClass('/')}>
            <Sparkles className="w-4 h-4" /> AI Assistant
          </Link>
          <Link href="/announcements" className={navClass('/announcements')}>
            <Megaphone className="w-4 h-4" /> Announcements
          </Link>
          <Link href="/chat" className={navClass('/chat')}>
            <MessageSquare className="w-4 h-4" /> Live Staff Chat
          </Link>
        </div>

        <div>
          <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Departments
          </p>
          <div className="space-y-1">
            {departments.map((dept) => (
              <Link
                key={dept.slug}
                href={`/departments/${dept.slug}`}
                className={navClass(`/departments/${dept.slug}`)}
              >
                <Building2 className="w-4 h-4" /> {dept.name}
              </Link>
            ))}
          </div>
        </div>

        {userRole === 'super_admin' && (
          <div>
            <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Administration
            </p>
            <Link href="/admin" className={navClass('/admin')}>
              <ShieldCheck className="w-4 h-4" /> Manage Employees
            </Link>
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-3">
        <div className="text-xs">
          <p className="text-slate-200 truncate font-medium">{userEmail}</p>
          <p className="text-slate-500 capitalize">{userRole.replace('_', ' ')}</p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>
    </aside>
  )
}