'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Plus, BookOpen, Archive, Loader2 } from 'lucide-react'

type KbEntry = {
  id: string
  title: string
  content: string
  category: string | null
  author_email: string | null
  created_at: string
}

export function DepartmentKbClient({
  departmentId,
  departmentName,
  initialEntries,
  canEdit,
  userEmail,
}: {
  departmentId: string
  departmentName: string
  initialEntries: KbEntry[]
  canEdit: boolean
  userEmail: string
}) {
  const supabase = createClient()
  const [entries, setEntries] = useState<KbEntry[]>(initialEntries)
  const [showForm, setShowForm] = useState(false)
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState('FAQ')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !content.trim()) return
    setSaving(true)
    setError(null)

    const { data, error: insertError } = await supabase
      .from('knowledge_base')
      .insert({
        department_id: departmentId,
        title: title.trim(),
        category,
        content: content.trim(),
        author_email: userEmail.toLowerCase(),
      })
      .select('id, title, content, category, author_email, created_at')
      .single()

    if (insertError || !data) {
      setError(insertError?.message ?? 'Failed to save entry.')
      setSaving(false)
      return
    }

    // Generate pgvector embedding so Gemini RAG can retrieve this immediately
    await fetch('/api/ai/embed', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ knowledgeId: data.id }),
    })

    setEntries((prev) => [data, ...prev])
    setTitle('')
    setContent('')
    setShowForm(false)
    setSaving(false)
  }

  const handleArchive = async (id: string) => {
    const { error: archiveError } = await supabase
      .from('knowledge_base')
      .update({ is_archived: true })
      .eq('id', id)

    if (!archiveError) {
      setEntries((prev) => prev.filter((item) => item.id !== id))
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{departmentName}</h1>
          <p className="text-sm text-slate-400">
            Institutional knowledge entries indexed for Belgium Compass AI.
          </p>
        </div>
        {canEdit && (
          <button
            onClick={() => setShowForm((v) => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition"
          >
            <Plus className="w-4 h-4" /> Add Entry
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
        >
          {error && <p className="text-sm text-red-400">{error}</p>}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Entry title (e.g. Staff Wi-Fi Password)"
              className="md:col-span-2 px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
            >
              <option value="FAQ">FAQ</option>
              <option value="Troubleshooting">Troubleshooting</option>
              <option value="Contact">Contact</option>
              <option value="Policy">Policy</option>
            </select>
          </div>
          <textarea
            required
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write the exact answer, steps, or contact details..."
            className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Saving & Indexing...' : 'Save Entry'}
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {entries.length === 0 ? (
          <div className="text-center py-12 bg-slate-900/50 border border-slate-800 rounded-2xl text-slate-400 text-sm">
            No knowledge entries in {departmentName} yet.
          </div>
        ) : (
          entries.map((entry) => (
            <div
              key={entry.id}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-blue-400 shrink-0" />
                  <h2 className="font-semibold text-white">{entry.title}</h2>
                  {entry.category && (
                    <span className="text-xs px-2 py-0.5 rounded-md bg-blue-600/20 text-blue-300">
                      {entry.category}
                    </span>
                  )}
                </div>
                {canEdit && (
                  <button
                    onClick={() => handleArchive(entry.id)}
                    title="Archive entry"
                    className="text-slate-500 hover:text-red-400 transition"
                  >
                    <Archive className="w-4 h-4" />
                  </button>
                )}
              </div>
              <p className="text-sm text-slate-300 whitespace-pre-wrap">{entry.content}</p>
              <p className="text-xs text-slate-500">
                Updated by {entry.author_email ?? 'Unknown'} •{' '}
                {new Date(entry.created_at).toLocaleDateString()}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}