import '@umstack/core/css'
import type { ReactNode } from 'react'

export const metadata = {
  title: 'umstack + Next.js 16 App Router',
  description: 'Server Components paired with @umstack/react Client Component boundaries.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
