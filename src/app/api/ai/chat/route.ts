import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { embedText, generateGroundedAnswer } from '@/lib/gemini'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { question } = await req.json()
  if (!question?.trim()) return NextResponse.json({ error: 'Question required' }, { status: 400 })

  const queryEmbedding = await embedText(question.trim())

  const { data: matches, error } = await supabase.rpc('match_knowledge_base', {
    query_embedding: queryEmbedding,
    match_threshold: 0.35,
    match_count: 5,
  })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const sources = matches ?? []
  const answer = await generateGroundedAnswer(question.trim(), sources)

  return NextResponse.json({
    answer,
    sources: sources.map((s: { id: string; title: string; department_name: string; category: string | null; similarity: number }) => ({
      id: s.id,
      title: s.title,
      department: s.department_name,
      category: s.category,
      similarity: Number(s.similarity.toFixed(2)),
    })),
  })
}