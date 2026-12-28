import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { embedText } from '@/lib/gemini'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { knowledgeId } = await req.json()
  if (!knowledgeId) return NextResponse.json({ error: 'knowledgeId required' }, { status: 400 })

  const { data: entry, error } = await supabase
    .from('knowledge_base')
    .select('id, title, content, category')
    .eq('id', knowledgeId)
    .single()

  if (error || !entry) return NextResponse.json({ error: 'Entry not found' }, { status: 404 })

  const vector = await embedText(`${entry.title}\n${entry.category ?? ''}\n${entry.content}`)

  const { error: updateError } = await supabase
    .from('knowledge_base')
    .update({ embedding: vector, updated_at: new Date().toISOString() })
    .eq('id', knowledgeId)

  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}