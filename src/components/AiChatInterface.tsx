// src/components/AiChatInterface.tsx
'use client'

import { useState } from 'react'
import { Send, Sparkles, BookOpen } from 'lucide-react'

type Source = { id: string; title: string; department: string; category: string | null; similarity: number }
type Message = { role: 'user' | 'assistant'; content: string; sources?: Source[] }

export function AiChatInterface() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Ask me about staff Wi-Fi, IT resolutions, Finance contacts, Faculty schedules, or Admin policies.',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const sendQuestion = async (e: React.FormEvent) => {
    e.preventDefault()
    const q = input.trim()
    if (!q || loading) return

    setInput('')
    setMessages((prev) => [...prev, { role: 'user', content: q }])
    setLoading(true)

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q }),
      })
      const data = await res.json()
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.answer ?? data.error ?? 'Something went wrong.',
          sources: data.sources,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto p-6">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="w-5 h-5 text-blue-400" />
        <h1 className="text-xl font-semibold">Belgium Compass AI</h1>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-1">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`rounded-2xl p-4 text-sm whitespace-pre-wrap ${
              m.role === 'user'
                ? 'bg-blue-600/20 border border-blue-500/30 ml-12'
                : 'bg-slate-900 border border-slate-800 mr-12'
            }`}
          >
            <p>{m.content}</p>
            {m.sources && m.sources.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-800 flex flex-wrap gap-2">
                {m.sources.map((s, i) => (
                  <span
                    key={s.id}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-slate-300"
                  >
                    <BookOpen className="w-3 h-3 text-blue-400" />
                    Source {i + 1}: {s.department} — {s.title}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && <p className="text-xs text-slate-400 animate-pulse">Searching knowledge base...</p>}
      </div>

      <form onSubmit={sendQuestion} className="mt-4 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. Who in Finance handles vendor invoices?"
          className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white flex items-center gap-2 text-sm font-medium"
        >
          <Send className="w-4 h-4" /> Ask
        </button>
      </form>
    </div>
  )
}