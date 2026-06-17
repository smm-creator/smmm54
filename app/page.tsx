'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import styles from './page.module.css'

const EXAMPLE_TOPICS = [
  'Тактичні рукавиці Mechanix Wear Original',
  'Берці LOWA Zephyr GTX',
  'Рюкзак 5.11 Tactical Rush72',
  'Балістичний захисний жилет',
  'Аптечка IFAK',
  'Панама мультикам',
  'Налобний ліхтар',
  'Термобілизна',
  'Ніж тактичний',
  'Турнікет CAT',
]

export default function HomePage() {
  const [topic, setTopic] = useState('')
  const [context, setContext] = useState('')
  const [output, setOutput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showContext, setShowContext] = useState(false)
  const outputRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    if (output && outputRef.current) {
      outputRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [output])

  const generate = useCallback(async () => {
    if (!topic.trim() || loading) return
    setError('')
    setOutput('')
    setLoading(true)

    abortRef.current = new AbortController()

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim(), context: context.trim() }),
        signal: abortRef.current.signal,
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || `HTTP ${res.status}`)
      }

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      if (!reader) throw new Error('Не вдалося отримати потік відповіді.')

      let accumulated = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        accumulated += decoder.decode(value, { stream: true })
        setOutput(accumulated)
      }
    } catch (err: unknown) {
      if ((err as { name?: string }).name === 'AbortError') return
      setError(err instanceof Error ? err.message : 'Невідома помилка.')
    } finally {
      setLoading(false)
    }
  }, [topic, context, loading])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) generate()
  }

  const handleStop = () => {
    abortRef.current?.abort()
    setLoading(false)
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(output)
  }

  const handleClear = () => {
    setOutput('')
    setError('')
    setTopic('')
    setContext('')
  }

  return (
    <div className={styles.root}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>⚔</span>
            <div>
              <div className={styles.logoTitle}>Military Content Director AI</div>
              <div className={styles.logoSub}>Контент-директор для українського воєнторгу</div>
            </div>
          </div>
          <div className={styles.headerBadges}>
            <span className={styles.badge}>GPT-4o</span>
            <span className={styles.badge + ' ' + styles.badgeGreen}>UA</span>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        {/* Input Section */}
        <section className={styles.inputSection}>
          <div className={styles.inputCard}>
            <div className={styles.inputHeader}>
              <h2 className={styles.inputTitle}>
                <span className={styles.inputTitleIcon}>🎯</span>
                Товар або тема
              </h2>
              <span className={styles.inputHint}>Ctrl+Enter — генерувати</span>
            </div>

            <input
              className={styles.topicInput}
              type="text"
              value={topic}
              onChange={e => setTopic(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Наприклад: Тактичні рукавиці Mechanix Wear Original"
              disabled={loading}
              autoFocus
            />

            {/* Examples */}
            <div className={styles.examples}>
              <span className={styles.examplesLabel}>Приклади:</span>
              {EXAMPLE_TOPICS.map(t => (
                <button
                  key={t}
                  className={styles.exampleChip}
                  onClick={() => setTopic(t)}
                  disabled={loading}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Context toggle */}
            <button
              className={styles.contextToggle}
              onClick={() => setShowContext(v => !v)}
              disabled={loading}
            >
              {showContext ? '▼' : '▶'} Додатковий контекст (необов'язково)
            </button>

            {showContext && (
              <textarea
                className={styles.contextInput}
                value={context}
                onChange={e => setContext(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Цільова аудиторія, платформа (Instagram/TikTok/Telegram), сезон, акції тощо..."
                rows={3}
                disabled={loading}
              />
            )}

            {/* Actions */}
            <div className={styles.actions}>
              {!loading ? (
                <button
                  className={styles.btnPrimary}
                  onClick={generate}
                  disabled={!topic.trim()}
                >
                  <span>⚡</span> Генерувати контент
                </button>
              ) : (
                <button className={styles.btnStop} onClick={handleStop}>
                  <span className={styles.stopDot} /> Зупинити
                </button>
              )}
              {(output || error) && !loading && (
                <>
                  <button className={styles.btnSecondary} onClick={handleCopy}>
                    📋 Копіювати
                  </button>
                  <button className={styles.btnGhost} onClick={handleClear}>
                    🗑 Очистити
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Error */}
        {error && (
          <div className={styles.errorBox}>
            <strong>Помилка:</strong> {error}
          </div>
        )}

        {/* Loading indicator */}
        {loading && !output && (
          <div className={styles.loadingBox}>
            <div className={styles.loadingDots}>
              <span /><span /><span />
            </div>
            <p>Генерую контент-план...</p>
          </div>
        )}

        {/* Output */}
        {output && (
          <section className={styles.outputSection} ref={outputRef}>
            <div className={styles.outputHeader}>
              <h2 className={styles.outputTitle}>
                📄 Контент-план: <em>{topic}</em>
              </h2>
              {loading && <span className={styles.streamingBadge}>● live</span>}
            </div>
            <div className={styles.outputBody}>
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h2: ({ children }) => <h2 className={styles.mdH2}>{children}</h2>,
                  h3: ({ children }) => <h3 className={styles.mdH3}>{children}</h3>,
                  strong: ({ children }) => <strong className={styles.mdStrong}>{children}</strong>,
                  li: ({ children }) => <li className={styles.mdLi}>{children}</li>,
                  p: ({ children }) => <p className={styles.mdP}>{children}</p>,
                  hr: () => <hr className={styles.mdHr} />,
                  code: ({ children }) => <code className={styles.mdCode}>{children}</code>,
                }}
              >
                {output}
              </ReactMarkdown>
            </div>
          </section>
        )}

        {/* Empty state */}
        {!output && !loading && !error && (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>🛡</div>
            <h3>Готовий до роботи</h3>
            <p>
              Введіть назву товару або тему — отримаєш повний контент-план:<br />
              5 топ-ідей · 10 додаткових ідей · 5 рілсів · 5 каруселей · 5 сторіс-серій · 5 дискусій
            </p>
          </div>
        )}
      </main>

      <footer className={styles.footer}>
        <p>Military Content Director AI — не SMM, а стратегічний контент для українського воєнторгу</p>
      </footer>
    </div>
  )
}
