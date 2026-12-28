import { GoogleGenAI } from '@google/genai'

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! })

export async function embedText(text: string): Promise<number[]> {
  const res = await ai.models.embedContent({
    model: 'text-embedding-004',
    contents: text,
  })
  const values = res.embeddings?.[0]?.values
  if (!values || values.length !== 768) {
    throw new Error('Expected 768-dimension embedding from Gemini')
  }
  return values
}

export async function generateGroundedAnswer(
  question: string,
  contextBlocks: { title: string; department_name: string; category: string | null; content: string }[]
): Promise<string> {
  const contextText = contextBlocks
    .map(
      (b, i) =>
        `[Source ${i + 1} | ${b.department_name}${b.category ? ` - ${b.category}` : ''}: ${b.title}]\n${b.content}`
    )
    .join('\n\n---\n\n')

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: `Staff Question: ${question}\n\nInstitutional Knowledge Base Context:\n${contextText || 'No matching records found.'}`,
    config: {
      systemInstruction:
        'You are Belgium Compass, an internal AI assistant for Belgium Campus iTversity staff. Answer strictly using the provided Institutional Knowledge Base Context. Cite sources inline as [Source 1], [Source 2], etc. If the answer is not in the context, say clearly that the information is not in the database and do not guess.',
    },
  })

  return response.text ?? 'No response generated.'
}