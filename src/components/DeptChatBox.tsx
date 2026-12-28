'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Hash, Send } from 'lucide-react'

type Channel = { id: string; name: string }
type ChatMessage = {
  id: string
  channel_id: string
  sender_email: string
  content: string
  created_at: string
}

export function DeptChatBox({
  channels,
  userEmail,
}: {
  channels: Channel[]
  userEmail: string
}) {
  const supabase = createClient()
  const [activeChannelId, setActiveChannelId] = useState(channels[0]?.id ?? '')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (!activeChannelId) return

    const loadMessages = async () => {
      const { data } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('channel_id', activeChannelId)
        .order('created_at', { ascending: true })
        .limit(100)
      setMessages(data ?? [])
    }

    loadMessages()

    const channel = supabase
      .channel(`room:${activeChannelId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `channel_id=eq.${activeChannelId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as ChatMessage])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [activeChannelId, supabase])

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    const text = input.trim()
    if (!text || !activeChannelId) return
    setSending(true)
    setInput('')

    await supabase.from('chat_messages').insert({
      channel_id: activeChannelId,
      sender_email: userEmail.toLowerCase(),
      content: text,
    })

    setSending(false)
  }

  const activeChannel = channels.find((c) => c.id === activeChannelId)

  return (
    <div className="flex h-full">
      {/* Channels list */}
      <div className="w-56 border-r border-slate-800 bg-slate-900/60 p-4 space-y-1 shrink-0">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-2 mb-3">
          Helpdesk Channels
        </p>
        {channels.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveChannelId(c.id)}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition ${
              c.id === activeChannelId
                ? 'bg-blue-600/20 text-blue-400 font-medium'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
            }`}
          >
            <Hash className="w-4 h-4" />
            <span>{c.name.replace(/^#/, '')}</span>
          </button>
        ))}
      </div>

      {/* Message area */}
      <div className="flex-1 flex flex-col">
        <div className="px-6 py-4 border-b border-slate-800 font-semibold text-white">
          {activeChannel?.name ?? 'Select a channel'}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {messages.map((m) => {
            const isMine = m.sender_email.toLowerCase() === userEmail.toLowerCase()
            return (
              <div
                key={m.id}
                className={`max-w-xl rounded-2xl px-4 py-2.5 text-sm ${
                  isMine
                    ? 'ml-auto bg-blue-600/20 border border-blue-500/30'
                    : 'bg-slate-900 border border-slate-800'
                }`}
              >
                <p className="text-xs text-slate-400 mb-1">{m.sender_email}</p>
                <p className="text-slate-100 whitespace-pre-wrap">{m.content}</p>
              </div>
            )
          })}
        </div>

        <form
          onSubmit={sendMessage}
          className="p-4 border-t border-slate-800 flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Message ${activeChannel?.name ?? 'channel'}...`}
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={sending}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium flex items-center gap-2"
          >
            <Send className="w-4 h-4" /> Send
          </button>
        </form>
      </div>
    </div>
  )
}