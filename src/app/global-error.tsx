'use client'

import './globals.css'
import ServiceErrorScreen from '@/components/ServiceErrorScreen'

export default function GlobalError({
  error,
  reset,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  reset: () => void
  unstable_retry?: () => void
}) {
  const msg = (error?.message || '').toLowerCase()
  const isDbQuota =
    msg.includes('p1001') ||
    msg.includes('compute time quota') ||
    msg.includes('connection refused') ||
    msg.includes("can't reach database")

  return (
    <html lang="en">
      <head>
        <title>12kebaad | Service Notice</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body style={{ background: '#0B0F19', color: '#F1F5F9', minHeight: '100vh' }}>
        <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem' }}>
          <ServiceErrorScreen
            errorType={isDbQuota ? 'NEON_COMPUTE_LIMIT' : 'UNEXPECTED_ERROR'}
            onRetry={() => {
              if (typeof unstable_retry === 'function') {
                unstable_retry()
              } else if (typeof reset === 'function') {
                reset()
              } else if (typeof window !== 'undefined') {
                window.location.reload()
              }
            }}
            errorMessage={error?.message}
            errorDigest={error?.digest}
          />
        </main>
      </body>
    </html>
  )
}
