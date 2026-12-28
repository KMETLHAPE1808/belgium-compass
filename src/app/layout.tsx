import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Belgium Compass',
  description: 'Internal AI Knowledge Hub & Staff Portal',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-950 text-slate-100 antialiased">{children}</body>
    </html>
  )
}