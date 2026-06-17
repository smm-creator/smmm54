import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { MILITARY_CONTENT_DIRECTOR_PROMPT } from '@/app/lib/systemPrompt'

export const runtime = 'nodejs'
export const maxDuration = 120

export async function POST(req: NextRequest) {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: 'OPENAI_API_KEY не налаштовано. Додайте ключ у Cursor Dashboard → Cloud Agents → Secrets.' },
      { status: 500 }
    )
  }

  let body: { topic?: string; context?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Невалідний JSON запит.' }, { status: 400 })
  }

  const { topic, context } = body
  if (!topic || topic.trim().length === 0) {
    return NextResponse.json({ error: 'Вкажіть товар або тему.' }, { status: 400 })
  }

  const userMessage = context
    ? `Товар/тема: ${topic.trim()}\nДодатковий контекст: ${context.trim()}`
    : `Товар/тема: ${topic.trim()}`

  const client = new OpenAI({ apiKey })

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      try {
        const completion = await client.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            { role: 'system', content: MILITARY_CONTENT_DIRECTOR_PROMPT },
            { role: 'user', content: userMessage },
          ],
          stream: true,
          temperature: 0.85,
          max_tokens: 4096,
        })

        for await (const chunk of completion) {
          const delta = chunk.choices[0]?.delta?.content
          if (delta) {
            controller.enqueue(encoder.encode(delta))
          }
        }
        controller.close()
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Помилка генерації.'
        controller.enqueue(encoder.encode(`\n\n**ПОМИЛКА:** ${message}`))
        controller.close()
      }
    },
  })

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Transfer-Encoding': 'chunked',
      'Cache-Control': 'no-cache',
      'X-Accel-Buffering': 'no',
    },
  })
}
