'use client'

import {
  clearAnonId,
  getStoredAnonId,
  getStoredQuizSessionId,
  isValidAnonId,
  setStoredQuizSessionId,
  WorkStylePreferences,
} from '@/lib/quizTypes'

let inFlightLinkPromise: Promise<{
  linked: boolean
  quizSessionId: string | null
  displayId?: string
} | null> | null = null
let inFlightLinkAnonId: string | null = null

export async function linkAnonymousQuizOnce(explicitAnonId?: string | null) {
  const anonId = isValidAnonId(explicitAnonId) ? explicitAnonId.trim() : getStoredAnonId()
  if (!anonId) return null

  if (inFlightLinkPromise && inFlightLinkAnonId === anonId) {
    return inFlightLinkPromise
  }

  inFlightLinkAnonId = anonId
  inFlightLinkPromise = fetch('/api/quiz/link', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ anonymousId: anonId }),
  })
    .then(async (res) => {
      if (!res.ok) return null
      const data = (await res.json()) as {
        success?: boolean
        linked?: boolean
        quizSessionId?: string | null
        displayId?: string
      }
      if (data?.success) {
        clearAnonId()
        if (data.quizSessionId) {
          setStoredQuizSessionId(data.quizSessionId)
        }
        return {
          linked: Boolean(data.linked),
          quizSessionId: data.quizSessionId ?? null,
          displayId: data.displayId,
        }
      }
      return null
    })
    .catch((err) => {
      console.error('Failed to link anonymous quiz session:', err)
      return null
    })
    .finally(() => {
      inFlightLinkPromise = null
      inFlightLinkAnonId = null
    })

  return inFlightLinkPromise
}

export interface QuizSessionSyncPayload {
  anonymousId?: string | null
  quizSessionId?: string | null
  currentStep?: number | null
  stream?: string | null
  selectedSectors?: string[] | null
  selectedTags?: string[] | null
  workStylePreferences?: WorkStylePreferences | null
  status?: 'IN_PROGRESS' | 'COMPLETED'
}

export async function syncQuizSessionProgress(
  payload: QuizSessionSyncPayload,
  useBeacon = false
): Promise<{
  quizSessionId?: string
  anonymousId?: string | null
  displayId?: string
} | null> {
  const body = {
    anonymousId: payload.anonymousId ?? getStoredAnonId(),
    quizSessionId: payload.quizSessionId ?? getStoredQuizSessionId(),
    currentStep: payload.currentStep ?? null,
    stream: payload.stream || null,
    selectedSectors:
      Array.isArray(payload.selectedSectors) && payload.selectedSectors.length > 0
        ? payload.selectedSectors
        : null,
    selectedTags:
      Array.isArray(payload.selectedTags) && payload.selectedTags.length > 0
        ? payload.selectedTags
        : null,
    workStylePreferences:
      payload.workStylePreferences &&
      Object.keys(payload.workStylePreferences).length > 0
        ? payload.workStylePreferences
        : null,
    status: payload.status || 'IN_PROGRESS',
  }

  if (useBeacon && typeof navigator !== 'undefined' && navigator.sendBeacon) {
    try {
      const blob = new Blob([JSON.stringify(body)], { type: 'application/json' })
      navigator.sendBeacon('/api/quiz/session', blob)
      return null
    } catch {
      // fall back to fetch
    }
  }

  try {
    const res = await fetch('/api/quiz/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      keepalive: true,
    })
    if (!res.ok) return null
    const data = (await res.json()) as {
      success?: boolean
      quizSessionId?: string
      anonymousId?: string | null
      displayId?: string
    }
    if (data?.quizSessionId) {
      setStoredQuizSessionId(data.quizSessionId)
    }
    return data
  } catch (err) {
    console.error('Failed to sync quiz progress:', err)
    return null
  }
}
