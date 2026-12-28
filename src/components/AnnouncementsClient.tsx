'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Megaphone, Pin, Plus } from 'lucide-react'

type Announcement = {
  id: string
  title: string
  body: string
  target_department_id: string | null
  is_pinned: boolean
  author_email: string | null
  created_at: string
}

type Dept = { id: string; name: string }

export function AnnouncementsClient({
  initialAnnouncements,
  departments,
  canPost,
  userEmail,
}: {
  initialAnnouncements: Announcement[]
  departments: Dept[]
  canPost: boolean
  userEmail: string
}) {
  const supabase = createClient()
  const [items, setItems] = useState<Announcement[]>(initialAnnouncements)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [targetDeptId, setTargetDeptId] = useState<string>('')
  const [isPinned, setIsPinned] = useState(false)
  const [posting, setPosting] = useState(false)

  const deptName = (id: string | null) =>
    id ? departments.find((d) => d.id === id)?.name ?? 'Department' : 'All Staff'

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !body.trim()) return
    setPosting(true)

    const { data, error } = await supabase
      .from('announcements')
      .insert({
        title: title.trim(),
        body: body.trim(),
        target_department_id: targetDeptId || null,
        is_pinned: isPinned,
        author_email: userEmail.toLowerCase(),
      })
      .select('*')
      .single()

    if (!error && data) {
      setItems((prev) =>
        [data, ...prev].sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned))
      )
      setTitle('')
      setBody('')
      setTargetDeptId('')
      setIsPinned(false)
      setShowForm(false)
    }
    setPosting(false)
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Megaphone className="w-6 h-6 text-blue-400" />
          <h1 className="text-2xl font-bold text-white">Announcements</h1>
        </div>
        {canPost && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" /> New Notice
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handlePost}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
        >
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement title"
            className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
          />
          <textarea
            required
            rows={3}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write the update..."
            className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
          />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <select
              value={targetDeptId}
              onChange={(e) => setTargetDeptId(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            >
              <option value="">All Staff (Institution-Wide)</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} Only
                </option>
              ))}
            </select>
            <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="rounded border-slate-700 bg-slate-950"
              />
              Pin to top
            </label>
            <button
              type="submit"
              disabled={posting}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium"
            >
              {posting ? 'Publishing...' : 'Publish'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {items.length === 0 ? (
          <p className="text-center py-12 text-slate-400 text-sm bg-slate-900/50 border border-slate-800 rounded-2xl">
            No announcements yet.
          </p>
        ) : (
          items.map((a) => (
            <div
              key={a.id}
              className={`rounded-2xl p-5 border space-y-2 ${
                a.is_pinned
                  ? 'bg-blue-950/30 border-blue-500/40'
                  : 'bg-slate-900 border-slate-800'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {a.is_pinned && <Pin className="w-4 h-4 text-blue-400" />}
                  <h2 className="font-semibold text-white">{a.title}</h2>
                </div>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300">
                  {deptName(a.target_department_id)}
                </span>
              </div>
              <p className="text-sm text-slate-300 whitespace-pre-wrap">{a.body}</p>
              <p className="text-xs text-slate-500">
                Posted by {a.author_email ?? 'Staff'} •{' '}
                {new Date(a.created_at).toLocaleString()}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}