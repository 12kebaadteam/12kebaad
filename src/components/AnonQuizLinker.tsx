'use client'

import { useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { getStoredAnonId } from '@/lib/quizTypes'
import { linkAnonymousQuizOnce } from '@/lib/quizTrackingClient'

export default function AnonQuizLinker() {
  const { status, data: session } = useSession()
  const attemptedRef = useRef<string | null>(null)

  useEffect(() => {
    if (status !== 'authenticated' || !session?.user) return
    const anonId = getStoredAnonId()
    if (!anonId) return
    if (attemptedRef.current === anonId) return
    attemptedRef.current = anonId

    linkAnonymousQuizOnce(anonId).catch(() => {
      attemptedRef.current = null
    })
  }, [status, session?.user])

  return null
}
