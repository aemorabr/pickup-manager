import type { Metadata } from 'next'
import Script from 'next/script'
import './globals.css'

export const metadata: Metadata = {
  title: 'Pickup Manager',
  description: 'Gestión de pickups de Ultimate Frisbee',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es">
      <head>
        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
      </head>
      <body>{children}</body>
    </html>
  )
}
