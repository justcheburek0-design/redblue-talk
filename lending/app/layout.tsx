import type { Metadata, Viewport } from 'next'
import '../src/index.css'

export const metadata: Metadata = {
  title: 'RED & BLUE Talk',
  description: 'Бесплатный разговорный клуб английского языка для подростков и студентов.',
  icons: { icon: `${process.env.REDBLUE_BASE_PATH ?? '/redblue'}/favicon.svg` },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  )
}
