'use client'

import { useEffect } from 'react'
import ServiceErrorScreen, { ServiceErrorType } from '@/components/ServiceErrorScreen'

function detectErrorType(error: Error & { digest?: string }): ServiceErrorType {
  const msg = (error?.message || '').toLowerCase()
  const isNeonOrDbError =
    msg.includes('p1001') ||
    msg.includes('compute time quota') ||
    msg.includes('quota') ||
    msg.includes('connection refused') ||
    msg.includes("can't reach database") ||
    msg.includes('econnrefused') ||
    msg.includes('etimedout') ||
    msg.includes('prismaclientinitializationerror')

  return isNeonOrDbError ? 'NEON_COMPUTE_LIMIT' : 'UNEXPECTED_ERROR'
}

export default function GlobalSegmentError({
  error,
  reset,
  unstable_retry,
}: {
  error: Error & { digest?: string }
  reset: () => void
  unstable_retry?: () => void
}) {
  useEffect(() => {
    console.error('Route Error Boundary:', error)
  }, [error])

  const errorType = detectErrorType(error)

  return (
    <ServiceErrorScreen
      errorType={errorType}
      onRetry={() => {
        if (typeof unstable_retry === 'function') {
          unstable_retry()
        } else {
          reset()
        }
      }}
      errorMessage={error?.message}
      errorDigest={error?.digest}
    />
  )
}
