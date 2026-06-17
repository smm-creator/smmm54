import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Military Content Director AI',
  description: 'AI-контент-директор для українського військового магазину та тактичного бренду',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="uk">
      <body>{children}</body>
    </html>
  )
}
