'use client'

import { useState, useEffect, useRef } from 'react'
export const dynamic = 'force-dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useSession, signIn } from 'next-auth/react'
import { motion } from 'framer-motion'
import {
  Zap,
  CheckCircle2,
  Lock,
  ChevronRight,
  Download,
  Bookmark,
  GraduationCap,
  Map,
  TrendingUp,
  Briefcase,
  Mail,
  RotateCcw,
  SlidersHorizontal,
  Share2,
  Check,
  Sparkles,
  Copy,
  AlertTriangle,
} from 'lucide-react'
import { exportToPDF } from '@/lib/pdfExport'
import { generateCareerStoryImage } from '@/lib/generateShareCard'
import { computeTypicalMidCareerLPA, formatLPA, formatSalaryRange } from '@/lib/formatters'
import {
  QUIZ_RESULTS_KEY,
  QUIZ_STATE_KEY,
  QUIZ_STATE_STORAGE_ALIAS,
  RankedCareerMatch,
  StoredQuizResults,
  STREAM_LABELS,
  clearAnonId,
  clearStoredQuizSessionId,
  decodeQuizStateToken,
  encodeQuizStateToken,
  formatEntryExam,
  formatTopCollegesList,
  formatTopCollegesText,
  getStoredAnonId,
  getStoredQuizSessionId,
  setStoredQuizSessionId,
} from '@/lib/quizTypes'
import { linkAnonymousQuizOnce } from '@/lib/quizTrackingClient'

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  )
}

export default function ResultsPage() {
  const router = useRouter()
  const { data: session, status } = useSession()
  const [results, setResults] = useState<StoredQuizResults | null>(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [bookmarked, setBookmarked] = useState<string[]>([])
  const [emailStatus, setEmailStatus] = useState<'idle' | 'sending' | 'sent' | 'paused'>('idle')
  const [sharing, setSharing] = useState(false)
  const [copiedShare, setCopiedShare] = useState(false)
  const [isInAppBrowser, setIsInAppBrowser] = useState(false)
  const [copiedResultsLink, setCopiedResultsLink] = useState(false)
  const [stateToken, setStateToken] = useState('')
  const persistedFingerprintRef = useRef<string | null>(null)

  const isAuthenticated = status === 'authenticated' && !!session?.user

  // Detect Instagram/Facebook/WhatsApp/Snapchat/LinkedIn in-app WebViews
  useEffect(() => {
    if (typeof navigator !== 'undefined') {
      setIsInAppBrowser(
        /Instagram|FBAN|FBAV|WhatsApp|Snapchat|LinkedInApp/i.test(navigator.userAgent || '')
      )
    }
  }, [])

  // 1. Load quiz results from localStorage/sessionStorage, URL ?q= token, or Neon DB fallback
  useEffect(() => {
    let active = true

    async function loadResults() {
      try {
        const searchParams =
          typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
        const qParam = searchParams?.get('q') || ''

        const raw =
          localStorage.getItem(QUIZ_RESULTS_KEY) ||
          localStorage.getItem('quiz_results') ||
          sessionStorage.getItem(QUIZ_RESULTS_KEY)
        if (raw) {
          const parsed = JSON.parse(raw) as StoredQuizResults
          if (parsed && Array.isArray(parsed.recommendations) && parsed.recommendations.length > 0) {
            const token =
              qParam ||
              encodeQuizStateToken({
                stream: parsed.stream || 'Any',
                selectedSectors: parsed.selectedSectors || [],
                selectedTags: parsed.selectedTags || [],
                workStylePreferences: parsed.workStylePreferences || {},
              })
            if (active) {
              setResults(parsed)
              if (token) setStateToken(token)
              setLoading(false)
            }
            return
          }
        }

        // Cross-browser / OAuth redirect recovery from ?q= token or saved quiz state
        const decodedFromUrl = decodeQuizStateToken(qParam)
        let recoveryState = decodedFromUrl
        if (!recoveryState) {
          const savedStateRaw =
            localStorage.getItem(QUIZ_STATE_KEY) ||
            localStorage.getItem(QUIZ_STATE_STORAGE_ALIAS) ||
            sessionStorage.getItem(QUIZ_STATE_KEY)
          if (savedStateRaw) {
            const parsedState = JSON.parse(savedStateRaw) as {
              stream?: string
              selectedSectors?: string[]
              selectedTags?: string[]
              workStylePreferences?: StoredQuizResults['workStylePreferences']
            }
            if (parsedState?.stream || parsedState?.selectedSectors?.length) {
              recoveryState = {
                stream: parsedState.stream || 'Any',
                selectedSectors: Array.isArray(parsedState.selectedSectors)
                  ? parsedState.selectedSectors
                  : [],
                selectedTags: Array.isArray(parsedState.selectedTags)
                  ? parsedState.selectedTags
                  : [],
                workStylePreferences: parsedState.workStylePreferences || {},
              }
            }
          }
        }

        if (recoveryState) {
          const stateToPersist = JSON.stringify({
            ...recoveryState,
            currentStep: 3,
          })
          try {
            localStorage.setItem(QUIZ_STATE_KEY, stateToPersist)
            localStorage.setItem(QUIZ_STATE_STORAGE_ALIAS, stateToPersist)
            sessionStorage.setItem(QUIZ_STATE_KEY, stateToPersist)
          } catch {
            // ignore storage errors
          }

          const res = await fetch('/api/quiz/analyze', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(recoveryState),
          })
          const analyzed = await res.json()
          if (res.ok && Array.isArray(analyzed?.recommendations) && analyzed.recommendations.length > 0) {
            const restored: StoredQuizResults = {
              ...analyzed,
              createdAt: new Date().toISOString(),
            }
            const serialized = JSON.stringify(restored)
            try {
              localStorage.setItem(QUIZ_RESULTS_KEY, serialized)
              localStorage.setItem('quiz_results', serialized)
              sessionStorage.setItem(QUIZ_RESULTS_KEY, serialized)
            } catch {
              // ignore storage errors
            }
            const token = qParam || encodeQuizStateToken(recoveryState)
            if (active) {
              setResults(restored)
              if (token) setStateToken(token)
              setLoading(false)
            }
            return
          }
        }

        // Fallback: if authenticated, load last saved results from Neon
        if (status === 'authenticated') {
          const res = await fetch('/api/user/results')
          const data = await res.json()
          if (active && data?.results?.recommendations?.length > 0) {
            setResults(data.results)
            const token = encodeQuizStateToken({
              stream: data.results.stream || 'Any',
              selectedSectors: data.results.selectedSectors || [],
              selectedTags: data.results.selectedTags || [],
              workStylePreferences: data.results.workStylePreferences || {},
            })
            if (token) setStateToken(token)
          }
        }
      } catch (err) {
        console.error('Error loading results:', err)
      } finally {
        if (active) setLoading(false)
      }
    }

    if (status !== 'loading') {
      loadResults()
    }

    try {
      const savedBookmarks = JSON.parse(
        localStorage.getItem('bookmarked_careers') || '[]'
      )
      setBookmarked(Array.isArray(savedBookmarks) ? savedBookmarks : [])
    } catch {
      // ignore
    }

    return () => {
      active = false
    }
  }, [status])

  // 2. Post-login persistence to Neon + single Resend Top-3 Email trigger
  useEffect(() => {
    if (!isAuthenticated || !results || !results.recommendations?.length) return

    const userEmail = session?.user?.email?.trim().toLowerCase() || session?.user?.id || 'user'
    const top3CareerIds = results.recommendations.slice(0, 3).map((r) => r.careerId)
    const fingerprint = `${userEmail}:${top3CareerIds.join(',')}`
    const emailedKey = `12kebaad_emailed_${fingerprint}`

    if (
      results.persistedForEmail?.trim().toLowerCase() === userEmail ||
      results.emailSentForEmail?.trim().toLowerCase() === userEmail ||
      persistedFingerprintRef.current === fingerprint
    ) {
      return
    }

    try {
      if (
        sessionStorage.getItem(emailedKey) === '1' ||
        localStorage.getItem(emailedKey) === '1'
      ) {
        persistedFingerprintRef.current = fingerprint
        return
      }
    } catch {
      // ignore storage errors
    }

    persistedFingerprintRef.current = fingerprint
    try {
      sessionStorage.setItem(emailedKey, '1')
    } catch {
      // ignore storage errors
    }

    let savedState: Partial<{ stream: string; selectedSectors: string[]; selectedTags: string[] }> = {}
    try {
      savedState = JSON.parse(localStorage.getItem(QUIZ_STATE_KEY) || '{}')
    } catch {
      // ignore
    }

    setEmailStatus('sending')

    const anonId = results.anonymousId || getStoredAnonId()
    let sessionId = results.quizSessionId || getStoredQuizSessionId()

    ;(async () => {
      if (anonId) {
        const linked = await linkAnonymousQuizOnce(anonId)
        if (linked?.quizSessionId && !sessionId) {
          sessionId = linked.quizSessionId
        }
      }

      const res = await fetch('/api/quiz/persist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stream: results.stream || savedState.stream || 'Any',
          selectedSectors: results.selectedSectors?.length
            ? results.selectedSectors
            : savedState.selectedSectors || [],
          selectedTags: results.selectedTags?.length
            ? results.selectedTags
            : savedState.selectedTags || [],
          workStylePreferences: results.workStylePreferences || {},
          recommendations: results.recommendations.slice(0, 3),
          anonymousId: anonId,
          quizSessionId: sessionId,
          sendEmail: true,
        }),
      })
      return res.json()
    })()
      .then((data) => {
        if (data?.success) {
          clearAnonId()
          if (data.quizSessionId) {
            setStoredQuizSessionId(data.quizSessionId)
          }
          try {
            sessionStorage.setItem(emailedKey, '1')
            localStorage.setItem(emailedKey, '1')
            const updated: StoredQuizResults = {
              ...results,
              quizSessionId: data.quizSessionId || results.quizSessionId,
              anonymousId: undefined,
              persistedForEmail: userEmail,
              emailSentForEmail: data.emailSent ? userEmail : results.emailSentForEmail,
            }
            const serialized = JSON.stringify(updated)
            localStorage.setItem(QUIZ_RESULTS_KEY, serialized)
            localStorage.setItem('quiz_results', serialized)
            sessionStorage.setItem(QUIZ_RESULTS_KEY, serialized)
            setResults(updated)
          } catch {
            // ignore
          }
          setEmailStatus(data.deduplicated ? 'idle' : data.emailSent ? 'sent' : 'paused')
        } else {
          try {
            sessionStorage.removeItem(emailedKey)
          } catch {
            // ignore
          }
          setEmailStatus('paused')
        }
      })
      .catch((err) => {
        console.error('Persist error:', err)
        try {
          sessionStorage.removeItem(emailedKey)
        } catch {
          // ignore
        }
        setEmailStatus('paused')
      })
  }, [isAuthenticated, results, session?.user?.email, session?.user?.id])

  const handleExport = async () => {
    setExporting(true)
    await exportToPDF('results-report', '12kebaad-career-report.pdf')
    setExporting(false)
  }

  const handleRetakeQuiz = () => {
    try {
      clearAnonId()
      clearStoredQuizSessionId()
      localStorage.removeItem(QUIZ_STATE_KEY)
      localStorage.removeItem(QUIZ_STATE_STORAGE_ALIAS)
      localStorage.removeItem(QUIZ_RESULTS_KEY)
      localStorage.removeItem('quiz_results')
      sessionStorage.removeItem(QUIZ_STATE_KEY)
      sessionStorage.removeItem(QUIZ_RESULTS_KEY)
      const keysToRemove: string[] = []
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const key = localStorage.key(i)
        if (key && (key.startsWith('12kb_persisted_') || key.startsWith('12kebaad_emailed_'))) {
          keysToRemove.push(key)
        }
      }
      for (const k of keysToRemove) {
        localStorage.removeItem(k)
      }
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const key = sessionStorage.key(i)
        if (key && key.startsWith('12kebaad_emailed_')) {
          sessionStorage.removeItem(key)
        }
      }
    } catch {
      // ignore storage errors
    }
    router.push('/quiz')
  }

  const handleEditAnswers = () => {
    router.push('/quiz?step=1')
  }

  const handleShareResult = async (topCareer: RankedCareerMatch) => {
    if (sharing) return
    setSharing(true)
    const shareUrl = 'https://12kebaad.in/quiz'

    try {
      const file = await generateCareerStoryImage({
        ...topCareer,
        matchPercentage: topCareer.matchScore,
      })

      if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: 'My 12kebaad Career Match',
            text: 'Find your career in 60s at https://12kebaad.in/quiz',
          })
          return
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            return
          }
          // Fall through to PNG download + link copy fallback
        }
      }

      const objectUrl = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = objectUrl
      link.download = '12kebaad-career-match.png'
      document.body.appendChild(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)

      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(shareUrl)
        } catch {
          // ignore clipboard errors
        }
      }

      setCopiedShare(true)
      setTimeout(() => setCopiedShare(false), 3000)
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return
      }
      console.error('Share failed:', err)
    } finally {
      setSharing(false)
    }
  }

  const toggleBookmark = async (careerId: string) => {
    const isBookmarked = bookmarked.includes(careerId)
    const updated = isBookmarked
      ? bookmarked.filter((id) => id !== careerId)
      : [...bookmarked, careerId]
    setBookmarked(updated)
    localStorage.setItem('bookmarked_careers', JSON.stringify(updated))

    if (session?.user?.id) {
      await fetch('/api/user/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          careerId,
          action: isBookmarked ? 'remove' : 'add',
        }),
      })
    }
  }

  const getEncodedStateToken = () => {
    if (stateToken) return stateToken
    if (!results) return ''
    return encodeQuizStateToken({
      stream: results.stream || 'Any',
      selectedSectors: results.selectedSectors || [],
      selectedTags: results.selectedTags || [],
      workStylePreferences: results.workStylePreferences || {},
    })
  }

  const handleCopyResultsLink = async () => {
    if (typeof window === 'undefined') return
    const token = getEncodedStateToken()
    const targetUrl = token
      ? `${window.location.origin}/results?q=${encodeURIComponent(token)}`
      : window.location.href

    let copied = false
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(targetUrl)
        copied = true
      } catch {
        copied = false
      }
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea')
        textarea.value = targetUrl
        textarea.setAttribute('readonly', '')
        textarea.style.position = 'fixed'
        textarea.style.left = '-9999px'
        document.body.appendChild(textarea)
        textarea.select()
        copied = document.execCommand('copy')
        textarea.remove()
      } catch {
        copied = false
      }
    }

    setCopiedResultsLink(true)
    setTimeout(() => setCopiedResultsLink(false), 3500)
  }

  const handleUnlockLogin = () => {
    const token = getEncodedStateToken()
    if (results) {
      try {
        const serializedResults = JSON.stringify(results)
        localStorage.setItem(QUIZ_RESULTS_KEY, serializedResults)
        localStorage.setItem('quiz_results', serializedResults)
        sessionStorage.setItem(QUIZ_RESULTS_KEY, serializedResults)
        const serializedState = JSON.stringify({
          stream: results.stream || 'Any',
          selectedSectors: results.selectedSectors || [],
          selectedTags: results.selectedTags || [],
          workStylePreferences: results.workStylePreferences || {},
          currentStep: 3,
        })
        localStorage.setItem(QUIZ_STATE_KEY, serializedState)
        localStorage.setItem(QUIZ_STATE_STORAGE_ALIAS, serializedState)
        sessionStorage.setItem(QUIZ_STATE_KEY, serializedState)
      } catch {
        // ignore storage errors
      }
    }
    const callbackUrl = token
      ? `/results?unlocked=1&q=${encodeURIComponent(token)}`
      : '/results?unlocked=1'
    signIn('google', { callbackUrl })
  }

  if (loading || status === 'loading') {
    return (
      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '4rem 1rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Loading your career matches...</p>
      </div>
    )
  }

  if (!results || !results.recommendations || results.recommendations.length === 0) {
    return (
      <div style={{ maxWidth: '640px', margin: '3rem auto', textAlign: 'center' }}>
        <div className="glass-panel" style={{ padding: '3rem 2rem' }}>
          <Sparkles size={40} style={{ color: 'var(--accent)', margin: '0 auto 1rem' }} />
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--primary)', marginBottom: '0.75rem' }}>
            Ready to discover your Top 3 careers?
          </h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '2rem', lineHeight: 1.6 }}>
            Take our 3-step career finder to see personalized career matches, salary ranges, and step-by-step roadmaps.
          </p>
          <Link href="/quiz" className="btn-primary">
            Take the 60s Career Match <ChevronRight size={18} />
          </Link>
        </div>
      </div>
    )
  }

  const top3 = results.recommendations.slice(0, 3)
  const card1 = top3[0]
  const lockedCards = top3.slice(1)

  const formatSalary = (c: RankedCareerMatch) => {
    const range = formatSalaryRange(c.salaryRangeMin, c.salaryRangeMax)
    const typical = formatLPA(computeTypicalMidCareerLPA(c.salaryRangeMin, c.salaryRangeMax))
    return `${typical} typical · ${range} /yr`
  }

  const renderMatchCard = (career: RankedCareerMatch, rankIndex: number, isPreviewLocked: boolean) => {
    const isBookmarked = bookmarked.includes(career.careerId)
    const stepsToShow = isAuthenticated
      ? career.roadmapSteps || []
      : (career.roadmapSteps || []).slice(0, 3)
    const colleges = formatTopCollegesList(career.topColleges)
    const entryRouteText = formatEntryExam(career.entryExam)

    return (
      <motion.article
        key={career.careerId}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: rankIndex * 0.08 }}
        className="glass-panel"
        style={{
          padding: 0,
          overflow: 'hidden',
          borderTop: rankIndex === 0 ? '4px solid var(--accent)' : '1px solid var(--border)',
        }}
      >
        <div style={{ padding: '1.5rem' }}>
          {/* Top row: Rank & Match % */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <span
                style={{
                  background: rankIndex === 0 ? 'var(--accent-badge-bg)' : 'var(--primary-badge-bg)',
                  color: rankIndex === 0 ? 'var(--accent)' : 'var(--primary)',
                  padding: '0.35rem 0.85rem',
                  borderRadius: '9999px',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                }}
              >
                #{rankIndex + 1} {rankIndex === 0 ? 'Best-Fit Career' : 'Top Match'}
              </span>
              <span className="stream-badge">{career.sector}</span>
            </div>

            <div
              style={{
                background: 'var(--success)',
                color: '#fff',
                padding: '0.4rem 0.95rem',
                borderRadius: '9999px',
                fontSize: '0.88rem',
                fontWeight: 800,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <Zap size={15} fill="white" aria-hidden="true" />
              {career.matchScore}% Match
            </div>
          </div>

          {/* Career Title & Salary */}
          <h2 style={{ fontSize: 'clamp(1.35rem, 3vw, 1.65rem)', fontWeight: 800, color: 'var(--primary)', marginBottom: '0.45rem' }}>
            {career.name}
          </h2>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', marginBottom: '1.15rem', color: 'var(--text-muted)', fontSize: '0.92rem', fontWeight: 600 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)' }}>
              <Briefcase size={16} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              {formatSalary(career)}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              <TrendingUp size={16} style={{ color: 'var(--success)' }} aria-hidden="true" />
              {career.job_demand_trend || 'Strong'} Demand ({career.demand}/10)
            </span>
          </div>

          {/* Match Reasons */}
          {career.matchReasons?.length > 0 && (
            <div style={{ background: 'var(--bg-offset)', border: '1px solid var(--border)', borderRadius: '14px', padding: '1rem 1.1rem', marginBottom: '1.25rem' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
                Why this fits you
              </p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {career.matchReasons.map((reason, rIdx) => (
                  <li key={rIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.92rem', color: 'var(--text-main)', fontWeight: 500 }}>
                    <CheckCircle2 size={16} style={{ color: 'var(--success)', flexShrink: 0, marginTop: '3px' }} aria-hidden="true" />
                    <span>{reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Roadmap Steps (First 3 unlocked for Card #1, full roadmap when authenticated) */}
          {stepsToShow.length > 0 && (
            <div style={{ marginBottom: isAuthenticated && colleges.length > 0 ? '1.25rem' : '0' }}>
              <p style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.65rem' }}>
                <Map size={16} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                {isAuthenticated ? 'Complete Step-by-Step Roadmap' : 'First 3 Roadmap Steps'}
              </p>
              <ol style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {stepsToShow.map((stepText, sIdx) => (
                  <li key={sIdx} style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    <span style={{ color: 'var(--text-main)' }}>{stepText}</span>
                  </li>
                ))}
              </ol>

              {!isAuthenticated && rankIndex === 0 && (career.roadmapSteps?.length || 0) > 3 && (
                <p style={{ fontSize: '0.82rem', color: 'var(--accent)', fontWeight: 600, marginTop: '0.6rem' }}>
                  + {(career.roadmapSteps?.length || 0) - 3} more roadmap steps &amp; top colleges unlock below
                </p>
              )}
            </div>
          )}

          {/* Top Colleges (Unlocked for logged-in users) */}
          {isAuthenticated && colleges.length > 0 && (
            <div style={{ marginTop: '1.15rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
              <p style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.6rem' }}>
                <GraduationCap size={16} style={{ color: 'var(--accent)' }} aria-hidden="true" />
                Top Colleges in India
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                {colleges.map((col, cIdx) => (
                  <span
                    key={cIdx}
                    style={{
                      background: 'var(--bg-offset)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      padding: '0.35rem 0.7rem',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      color: 'var(--text-main)',
                    }}
                  >
                    {col}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Card Footer */}
        <div
          style={{
            background: 'var(--bg-offset)',
            padding: '1rem 1.5rem',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem 1.25rem', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>
            <span>
              Degree: <strong style={{ color: 'var(--text-main)' }}>{career.degreeRequired || "Bachelor's"}</strong>
            </span>
            <span>
              Entry: <strong style={{ color: 'var(--text-main)' }}>{entryRouteText}</strong>
            </span>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {!isPreviewLocked && (
              <>
                {rankIndex === 0 && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => handleShareResult(career)}
                      disabled={sharing}
                      className="btn-secondary"
                      style={{
                        padding: '0.55rem 0.95rem',
                        fontSize: '0.86rem',
                        minHeight: '42px',
                        gap: '0.4rem',
                      }}
                    >
                      <Share2 size={15} aria-hidden="true" />
                      {sharing ? 'Creating Story...' : 'Share Result'}
                    </button>
                    {copiedShare && (
                      <span
                        role="status"
                        aria-live="polite"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: 'var(--success)',
                          background: 'var(--success-badge-bg)',
                          padding: '0.3rem 0.65rem',
                          borderRadius: '9999px',
                        }}
                      >
                        <Check size={13} aria-hidden="true" />
                        Story saved &amp; link copied!
                      </span>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => toggleBookmark(career.careerId)}
                  style={{
                    background: isBookmarked ? 'var(--primary-badge-bg)' : 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    padding: '0.55rem',
                    borderRadius: '10px',
                    color: isBookmarked ? 'var(--primary)' : 'var(--text-muted)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    minHeight: '42px',
                    minWidth: '42px',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  aria-label={isBookmarked ? `Remove ${career.name} bookmark` : `Bookmark ${career.name}`}
                >
                  <Bookmark size={18} fill={isBookmarked ? 'currentColor' : 'none'} />
                </button>
                <Link
                  href={`/career/${career.slug || career.careerId}`}
                  className="btn-primary"
                  style={{ padding: '0.55rem 1.15rem', fontSize: '0.88rem', minHeight: '42px' }}
                >
                  Explore Full Career <ChevronRight size={16} aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
      </motion.article>
    )
  }

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.75rem' }}>
        <div>
          <p style={{ color: 'var(--accent)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.78rem', marginBottom: '0.3rem' }}>
            Personalized Career Report · {STREAM_LABELS[results.stream] || results.stream}
          </p>
          <h1 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.2rem)', fontWeight: 800, color: 'var(--primary)', lineHeight: 1.2 }}>
            Your Top 3 Career Matches
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          {isAuthenticated && (
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="btn-secondary"
              style={{ padding: '0.55rem 1rem', fontSize: '0.85rem', minHeight: '42px' }}
            >
              <Download size={16} style={{ marginRight: '6px' }} aria-hidden="true" />
              {exporting ? 'Generating...' : 'Download PDF'}
            </button>
          )}
          <button
            type="button"
            onClick={handleEditAnswers}
            className="btn-secondary"
            style={{ padding: '0.55rem 1rem', fontSize: '0.85rem', minHeight: '42px', gap: '0.4rem' }}
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            Edit Answers
          </button>
          <button
            type="button"
            onClick={handleRetakeQuiz}
            className="btn-secondary"
            style={{ padding: '0.55rem 1rem', fontSize: '0.85rem', minHeight: '42px', gap: '0.4rem' }}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Retake Quiz
          </button>
        </div>
      </div>

      {/* Email status toast when unlocked */}
      {isAuthenticated && emailStatus === 'sent' && session?.user?.email && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            padding: '0.85rem 1.1rem',
            borderRadius: '14px',
            background: 'var(--success-badge-bg)',
            border: '1px solid var(--success)',
            color: 'var(--text-main)',
            fontSize: '0.88rem',
            fontWeight: 600,
            marginBottom: '1.5rem',
          }}
        >
          <Mail size={18} style={{ color: 'var(--success)', flexShrink: 0 }} aria-hidden="true" />
          <span>
            Your Top 3 career report, salaries, and top colleges have been emailed to{' '}
            <strong>{session.user.email}</strong>.
          </span>
        </div>
      )}

      {isAuthenticated && emailStatus === 'paused' && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.7rem',
            padding: '0.9rem 1.15rem',
            borderRadius: '14px',
            background: 'rgba(255, 158, 100, 0.14)',
            border: '1px solid rgba(255, 158, 100, 0.42)',
            color: 'var(--text-main)',
            fontSize: '0.88rem',
            fontWeight: 600,
            lineHeight: 1.45,
            marginBottom: '1.5rem',
          }}
        >
          <Mail size={18} style={{ color: 'var(--accent)', flexShrink: 0 }} aria-hidden="true" />
          <span>
            Your Top 3 matches are unlocked below! Email summary delivery is temporarily paused due to high daily traffic—please bookmark or share your results now.
          </span>
        </div>
      )}

      {/* Card #1 — 100% Unlocked for Everyone */}
      <div style={{ marginBottom: '1.5rem' }}>
        {card1 && renderMatchCard(card1, 0, false)}
      </div>

      {/* Cards #2 & #3 — Unlocked for Authenticated Users, Blurred + Lock CTA for Guests */}
      {lockedCards.length > 0 && (
        isAuthenticated ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {lockedCards.map((career, idx) => renderMatchCard(career, idx + 1, false))}
          </div>
        ) : (
          <div className="results-locked-section">
            <div className="results-blurred-content" aria-hidden="true" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {lockedCards.map((career, idx) => renderMatchCard(career, idx + 1, true))}
            </div>

            <div className="results-lock-overlay">
              <div className="results-lock-card">
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '14px',
                    background: 'var(--accent-badge-bg)',
                    color: 'var(--accent)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1rem',
                  }}
                  aria-hidden="true"
                >
                  <Lock size={24} />
                </div>

                <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--primary)', lineHeight: 1.3, marginBottom: '0.6rem' }}>
                  Unlock Your #2 &amp; #3 Matches, Top Colleges &amp; Full Step-by-Step Roadmap
                </h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.5, marginBottom: '1.25rem' }}>
                  Sign in free with Google to reveal your remaining Top 3 matches, full career roadmaps, top Indian colleges, and get a copy sent straight to your inbox.
                </p>

                {isInAppBrowser && (
                  <div
                    role="alert"
                    style={{
                      textAlign: 'left',
                      background: 'rgba(245, 158, 11, 0.12)',
                      border: '1px solid rgba(245, 158, 11, 0.45)',
                      borderRadius: '14px',
                      padding: '1rem 1.1rem',
                      marginBottom: '1.15rem',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        color: 'var(--accent)',
                        fontWeight: 800,
                        fontSize: '0.92rem',
                        marginBottom: '0.4rem',
                      }}
                    >
                      <AlertTriangle size={17} aria-hidden="true" style={{ flexShrink: 0 }} />
                      <span>Opened inside Instagram or WhatsApp?</span>
                    </div>
                    <p
                      style={{
                        fontSize: '0.84rem',
                        color: 'var(--text-main)',
                        lineHeight: 1.5,
                        margin: '0 0 0.8rem 0',
                      }}
                    >
                      Google Sign-In is blocked inside app browsers. Tap the <strong>•••</strong> menu at the top/bottom corner and choose <strong>Open in Chrome / Safari</strong>—your quiz answers are already saved!
                    </p>
                    <button
                      type="button"
                      onClick={handleCopyResultsLink}
                      className="btn-secondary"
                      style={{
                        width: '100%',
                        padding: '0.6rem 1rem',
                        fontSize: '0.85rem',
                        minHeight: '42px',
                        gap: '0.45rem',
                      }}
                    >
                      {copiedResultsLink ? (
                        <>
                          <Check size={15} aria-hidden="true" />
                          Link Copied! Paste in Chrome / Safari
                        </>
                      ) : (
                        <>
                          <Copy size={15} aria-hidden="true" />
                          Copy Results Link
                        </>
                      )}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleUnlockLogin}
                  className="btn-primary"
                  style={{ width: '100%', padding: '0.9rem 1.5rem', fontSize: '0.98rem', gap: '0.65rem' }}
                >
                  <GoogleIcon />
                  Unlock Free with Google
                </button>

                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.85rem' }}>
                  Your quiz answers are saved automatically · Instant access
                </p>
              </div>
            </div>
          </div>
        )
      )}

      {/* Hidden PDF Report Template (Used when logged in) */}
      <div
        id="results-report"
        style={{
          position: 'fixed',
          left: '-2000px',
          top: '0',
          width: '794px',
          padding: '60px 40px',
          background: '#ffffff',
          color: '#000',
          zIndex: -1,
          pointerEvents: 'none',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '2px solid #1E3A5F', paddingBottom: '20px', marginBottom: '30px' }}>
          <div>
            <h1 style={{ color: '#1E3A5F', margin: 0 }}>12kebaad.in</h1>
            <p style={{ margin: 0, opacity: 0.6 }}>Top 3 Personalized Career Matches</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <p style={{ margin: 0, fontWeight: 'bold' }}>Date: {new Date().toLocaleDateString()}</p>
            <p style={{ margin: 0 }}>Stream: {STREAM_LABELS[results.stream] || results.stream}</p>
          </div>
        </div>

        {top3.map((career, idx) => (
          <div key={career.careerId} className="career-pdf-block" style={{ marginBottom: '28px', borderBottom: '1px solid #eee', paddingBottom: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <h3 style={{ margin: 0 }}>{idx + 1}. {career.name}</h3>
              <span style={{ fontWeight: 'bold', color: '#E8630A' }}>{career.matchScore}% Match</span>
            </div>
            <p style={{ margin: '0 0 8px 0', fontSize: '13px', color: '#333' }}>{formatSalary(career)}</p>
            <p style={{ margin: '0 0 10px 0', fontSize: '13px' }}>{career.matchReasons?.join(' • ')}</p>
            {career.roadmapSteps?.length > 0 && (
              <ul style={{ margin: '8px 0', paddingLeft: '20px', fontSize: '12px', lineHeight: '1.5' }}>
                {career.roadmapSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            )}
            <p style={{ margin: '6px 0 0 0', fontSize: '12px', color: '#555' }}>
              <strong>Top Colleges:</strong> {formatTopCollegesText(career.topColleges)}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
