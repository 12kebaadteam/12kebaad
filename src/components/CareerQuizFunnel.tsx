'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Atom,
  Dna,
  TrendingUp,
  Palette,
  Compass,
  Check,
  ArrowRight,
  ArrowLeft,
  Cpu,
  Wrench,
  FlaskConical,
  Stethoscope,
  Landmark,
  Sparkles,
  Megaphone,
  GraduationCap,
  Shield,
  Wheat,
  Trophy,
  Briefcase,
  Clock,
  Laptop,
  Building2,
  Rocket,
  FileCheck2,
  Award,
  Activity,
  Monitor,
  Loader2,
} from 'lucide-react'
import {
  QuizState,
  QUIZ_STATE_KEY,
  QUIZ_STATE_STORAGE_ALIAS,
  QUIZ_RESULTS_KEY,
  StreamOption,
  WorkStylePreferences,
  encodeQuizStateToken,
  getOrCreateAnonId,
  getStoredAnonId,
  getStoredQuizSessionId,
  setStoredQuizSessionId,
} from '@/lib/quizTypes'
import {
  linkAnonymousQuizOnce,
  syncQuizSessionProgress,
} from '@/lib/quizTrackingClient'

interface SectorItem {
  name: string
  count: number
}

interface SectorTagItem {
  tag: string
  count: number
}

const STREAM_OPTIONS: {
  id: StreamOption
  label: string
  subLabel: string
  icon: React.ReactNode
}[] = [
  {
    id: 'Science_PCM',
    label: 'Science (PCM)',
    subLabel: 'Physics, Chemistry & Maths — Engineering, Tech, Aviation',
    icon: <Atom size={24} />,
  },
  {
    id: 'Science_PCB',
    label: 'Science (PCB)',
    subLabel: 'Physics, Chemistry & Biology — Medicine, Biotech, Healthcare',
    icon: <Dna size={24} />,
  },
  {
    id: 'Commerce',
    label: 'Commerce',
    subLabel: 'Accounts, Economics & Business — Finance, CA, Management',
    icon: <TrendingUp size={24} />,
  },
  {
    id: 'Arts',
    label: 'Arts / Humanities',
    subLabel: 'History, Psychology, Design, Law, Media & Civil Services',
    icon: <Palette size={24} />,
  },
  {
    id: 'Any',
    label: 'Not Sure / Any Stream',
    subLabel: 'Explore all career paths without stream restrictions',
    icon: <Compass size={24} />,
  },
]

const SECTOR_META: Record<string, { desc: string; icon: React.ReactNode }> = {
  Technology: { desc: 'Software, AI, Data & Cloud', icon: <Cpu size={20} /> },
  Engineering: { desc: 'Core, Mech, Civil & EV', icon: <Wrench size={20} /> },
  Science: { desc: 'Research, Space & Labs', icon: <FlaskConical size={20} /> },
  Healthcare: { desc: 'Medicine, Therapy & Bio', icon: <Stethoscope size={20} /> },
  Finance: { desc: 'Banking, CA, Markets & Biz', icon: <Landmark size={20} /> },
  Creative: { desc: 'Design, Film, Music & Art', icon: <Sparkles size={20} /> },
  Media: { desc: 'Marketing, Journalism & PR', icon: <Megaphone size={20} /> },
  Education: { desc: 'Teaching, EdTech & Coaching', icon: <GraduationCap size={20} /> },
  Government: { desc: 'IAS, Defence, Rail & Law', icon: <Shield size={20} /> },
  Agriculture: { desc: 'AgriTech, Soil & Ecology', icon: <Wheat size={20} /> },
  Sports: { desc: 'Fitness, Coaching & Athletics', icon: <Trophy size={20} /> },
  Other: { desc: 'Law, Hospitality & Management', icon: <Briefcase size={20} /> },
}

const VIBE_QUESTIONS: {
  key: keyof WorkStylePreferences
  category: string
  optionA: {
    value: string
    title: string
    subtitle: string
    icon: React.ReactNode
  }
  optionB: {
    value: string
    title: string
    subtitle: string
    icon: React.ReactNode
  }
}[] = [
  {
    key: 'timeline',
    category: 'Timeline to First Job',
    optionA: {
      value: 'fast_entry',
      title: 'Start earning within 3–4 years',
      subtitle: 'Quick degree or skill track directly into the workforce',
      icon: <Rocket size={24} />,
    },
    optionB: {
      value: 'long_study',
      title: 'Okay studying 5–7+ years (MD/Law/PhD)',
      subtitle: 'Willing to invest deeper years for specialized credentials',
      icon: <Clock size={24} />,
    },
  },
  {
    key: 'location',
    category: 'Work Location',
    optionA: {
      value: 'remote_yes',
      title: 'Laptop & remote work flexibility',
      subtitle: 'Work from anywhere or hybrid office setup',
      icon: <Laptop size={24} />,
    },
    optionB: {
      value: 'remote_no',
      title: 'On-site, lab, hospital, or field work',
      subtitle: 'Prefer real-world venues, studios, clinics, or sites',
      icon: <Building2 size={24} />,
    },
  },
  {
    key: 'independence',
    category: 'Career Structure',
    optionA: {
      value: 'self_emp_yes',
      title: 'Freedom to freelance or build my own practice',
      subtitle: 'Independent consulting, studio, clinic, or startup',
      icon: <Sparkles size={24} />,
    },
    optionB: {
      value: 'self_emp_no',
      title: 'Structured corporate or government career',
      subtitle: 'Clear ladder, steady teams, and institutional backing',
      icon: <Landmark size={24} />,
    },
  },
  {
    key: 'exams',
    category: 'Entry Route',
    optionA: {
      value: 'exam_yes',
      title: 'Ready to crack competitive exams (JEE/NEET/CLAT/UPSC)',
      subtitle: 'Thrives in high-stakes national entrance tests',
      icon: <Award size={24} />,
    },
    optionB: {
      value: 'exam_no',
      title: 'Prefer merit, skill, or portfolio admission',
      subtitle: 'Focus on practical projects, interviews, or board marks',
      icon: <FileCheck2 size={24} />,
    },
  },
  {
    key: 'workNature',
    category: 'Daily Work Style',
    optionA: {
      value: 'physical_high',
      title: 'Active, hands-on, on-my-feet work',
      subtitle: 'Movement, fieldwork, labs, sports, or operations',
      icon: <Activity size={24} />,
    },
    optionB: {
      value: 'physical_low',
      title: 'Desk, screen, and analytical thinking',
      subtitle: 'Deep focus on systems, writing, code, or strategy',
      icon: <Monitor size={24} />,
    },
  },
  {
    key: 'trajectory',
    category: 'Industry Trajectory',
    optionA: {
      value: 'trend_growing',
      title: 'Fast-growing, modern, high-innovation roles',
      subtitle: 'Emerging industries with rapid change and upside',
      icon: <TrendingUp size={24} />,
    },
    optionB: {
      value: 'trend_stable',
      title: 'Established, evergreen, stable professions',
      subtitle: 'Time-tested careers with predictable long-term demand',
      icon: <Shield size={24} />,
    },
  },
]

const DEFAULT_STATE: QuizState = {
  stream: '',
  selectedSectors: [],
  selectedTags: [],
  workStylePreferences: {},
  currentStep: 1,
}

export default function CareerQuizFunnel({
  initialStep,
  careersLabel = '365+',
}: {
  initialStep?: 1 | 2 | 3
  careersLabel?: string
}) {
  const router = useRouter()
  const { status: authStatus } = useSession()
  const [quizState, setQuizState] = useState<QuizState>(DEFAULT_STATE)
  const [hydrated, setHydrated] = useState(false)
  const [sectors, setSectors] = useState<SectorItem[]>([])
  const [sectorTagsMap, setSectorTagsMap] = useState<Record<string, SectorTagItem[]>>({})
  const [metaLoading, setMetaLoading] = useState(true)
  const [sectorLimitWarning, setSectorLimitWarning] = useState(false)
  const [vibeIndex, setVibeIndex] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [anonId, setAnonId] = useState<string | null>(null)
  const [quizSessionId, setQuizSessionId] = useState<string | null>(null)
  const vibeLockRef = useRef(false)
  const tier2BRef = useRef<HTMLDivElement>(null)
  const initialSyncDoneRef = useRef(false)
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const latestQuizStateRef = useRef<QuizState>(DEFAULT_STATE)
  const latestIdsRef = useRef<{ anonId: string | null; quizSessionId: string | null }>({
    anonId: null,
    quizSessionId: null,
  })

  // Load persisted anonymous state from localStorage / sessionStorage
  useEffect(() => {
    try {
      const raw =
        localStorage.getItem(QUIZ_STATE_KEY) ||
        localStorage.getItem(QUIZ_STATE_STORAGE_ALIAS) ||
        sessionStorage.getItem(QUIZ_STATE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<QuizState>
        const nextStep = initialStep || parsed.currentStep || 1
        setQuizState({
          stream: (parsed.stream as StreamOption) || '',
          selectedSectors: Array.isArray(parsed.selectedSectors) ? parsed.selectedSectors : [],
          selectedTags: Array.isArray(parsed.selectedTags) ? parsed.selectedTags : [],
          workStylePreferences: parsed.workStylePreferences || {},
          currentStep: nextStep,
        })
      } else if (initialStep) {
        setQuizState((prev) => ({ ...prev, currentStep: initialStep }))
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true)
    }
  }, [initialStep])

  // Persist anonymous state to localStorage and sessionStorage on every change
  useEffect(() => {
    if (!hydrated) return
    latestQuizStateRef.current = quizState
    try {
      const serialized = JSON.stringify(quizState)
      localStorage.setItem(QUIZ_STATE_KEY, serialized)
      localStorage.setItem(QUIZ_STATE_STORAGE_ALIAS, serialized)
      sessionStorage.setItem(QUIZ_STATE_KEY, serialized)
    } catch {
      // ignore storage errors
    }
  }, [quizState, hydrated])

  // Register a database record immediately when user begins the quiz (anonymous ANON-YYYYMMDD-XXXX or registered)
  useEffect(() => {
    if (!hydrated || authStatus === 'loading') return
    let active = true

    async function initQuizSession() {
      let currentAnonId: string | null = null
      let currentSessionId = getStoredQuizSessionId()

      if (authStatus === 'authenticated') {
        const storedAnon = getStoredAnonId()
        if (storedAnon) {
          const linked = await linkAnonymousQuizOnce(storedAnon)
          if (linked?.quizSessionId) {
            currentSessionId = linked.quizSessionId
          }
        }
      } else {
        currentAnonId = getOrCreateAnonId()
      }

      if (!active) return
      setAnonId(currentAnonId)
      if (currentSessionId) setQuizSessionId(currentSessionId)
      latestIdsRef.current = { anonId: currentAnonId, quizSessionId: currentSessionId }

      const res = await syncQuizSessionProgress({
        anonymousId: currentAnonId,
        quizSessionId: currentSessionId,
        currentStep: latestQuizStateRef.current.currentStep,
        stream: latestQuizStateRef.current.stream || null,
        selectedSectors: latestQuizStateRef.current.selectedSectors,
        selectedTags: latestQuizStateRef.current.selectedTags,
        workStylePreferences: latestQuizStateRef.current.workStylePreferences,
        status: 'IN_PROGRESS',
      })

      if (!active) return
      if (res?.quizSessionId) {
        setQuizSessionId(res.quizSessionId)
        latestIdsRef.current.quizSessionId = res.quizSessionId
      }
      if (res?.anonymousId && authStatus !== 'authenticated') {
        setAnonId(res.anonymousId)
        latestIdsRef.current.anonId = res.anonymousId
      }
      initialSyncDoneRef.current = true
    }

    initQuizSession()
    return () => {
      active = false
    }
  }, [hydrated, authStatus])

  // Progressively sync user choices to DB as they select stream, sectors, tags, or work-style options
  useEffect(() => {
    if (!hydrated || !initialSyncDoneRef.current || submitting) return
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current)
    }
    syncTimerRef.current = setTimeout(() => {
      syncQuizSessionProgress({
        anonymousId: latestIdsRef.current.anonId,
        quizSessionId: latestIdsRef.current.quizSessionId,
        currentStep: quizState.currentStep,
        stream: quizState.stream || null,
        selectedSectors: quizState.selectedSectors,
        selectedTags: quizState.selectedTags,
        workStylePreferences: quizState.workStylePreferences,
        status: 'IN_PROGRESS',
      }).then((res) => {
        if (res?.quizSessionId && !latestIdsRef.current.quizSessionId) {
          latestIdsRef.current.quizSessionId = res.quizSessionId
          setQuizSessionId(res.quizSessionId)
        }
      })
    }, 350)

    return () => {
      if (syncTimerRef.current) {
        clearTimeout(syncTimerRef.current)
      }
    }
  }, [quizState, hydrated, submitting])

  // Flush partial quiz state cleanly if visitor abandons midway / leaves page
  useEffect(() => {
    if (!hydrated) return
    const flushOnLeave = () => {
      if (!initialSyncDoneRef.current) return
      syncQuizSessionProgress(
        {
          anonymousId: latestIdsRef.current.anonId,
          quizSessionId: latestIdsRef.current.quizSessionId,
          currentStep: latestQuizStateRef.current.currentStep,
          stream: latestQuizStateRef.current.stream || null,
          selectedSectors: latestQuizStateRef.current.selectedSectors,
          selectedTags: latestQuizStateRef.current.selectedTags,
          workStylePreferences: latestQuizStateRef.current.workStylePreferences,
          status: 'IN_PROGRESS',
        },
        true
      )
    }
    window.addEventListener('pagehide', flushOnLeave)
    return () => {
      window.removeEventListener('pagehide', flushOnLeave)
    }
  }, [hydrated])

  // Fetch live sectors and sector-specific interestTags from Neon DB
  useEffect(() => {
    let active = true
    fetch('/api/quiz/meta')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return
        if (Array.isArray(data.sectors)) setSectors(data.sectors)
        if (data.sectorTags) setSectorTagsMap(data.sectorTags)
      })
      .catch((err) => {
        console.error('Failed to load quiz metadata:', err)
      })
      .finally(() => {
        if (active) setMetaLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  // Compute distinct tags belonging to chosen sector(s), sorted by frequency (8-16 tags sweet spot)
  const availableTags = useMemo(() => {
    if (quizState.selectedSectors.length === 0) return []
    const combinedFreq = new Map<string, number>()
    for (const sector of quizState.selectedSectors) {
      const list = sectorTagsMap[sector] || []
      for (const item of list) {
        combinedFreq.set(item.tag, (combinedFreq.get(item.tag) || 0) + item.count)
      }
    }
    const sorted = [...combinedFreq.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([tag]) => tag)

    // Keep clean mobile-friendly tag wall (up to 16 top tags for chosen sectors)
    return sorted.slice(0, 16)
  }, [quizState.selectedSectors, sectorTagsMap])

  // Prune any selected tags that are no longer in availableTags after changing sectors
  useEffect(() => {
    if (!hydrated || availableTags.length === 0) return
    setQuizState((prev) => {
      const filtered = prev.selectedTags.filter((t) => availableTags.includes(t))
      if (filtered.length === prev.selectedTags.length) return prev
      return { ...prev, selectedTags: filtered }
    })
  }, [availableTags, hydrated])

  const setStep = (step: 1 | 2 | 3) => {
    setQuizState((prev) => ({ ...prev, currentStep: step }))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSelectStream = (streamId: StreamOption) => {
    setQuizState((prev) => ({ ...prev, stream: streamId }))
  }

  const toggleSector = (sectorName: string) => {
    setSectorLimitWarning(false)
    setQuizState((prev) => {
      const exists = prev.selectedSectors.includes(sectorName)
      if (exists) {
        return {
          ...prev,
          selectedSectors: prev.selectedSectors.filter((s) => s !== sectorName),
        }
      }
      if (prev.selectedSectors.length >= 3) {
        setSectorLimitWarning(true)
        return prev
      }
      const updated = [...prev.selectedSectors, sectorName]
      if (prev.selectedSectors.length === 0) {
        setTimeout(() => {
          tier2BRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
        }, 180)
      }
      return { ...prev, selectedSectors: updated }
    })
  }

  const toggleTag = (tag: string) => {
    setQuizState((prev) => {
      const exists = prev.selectedTags.includes(tag)
      return {
        ...prev,
        selectedTags: exists
          ? prev.selectedTags.filter((t) => t !== tag)
          : [...prev.selectedTags, tag],
      }
    })
  }

  const submitQuiz = async (finalPrefs: WorkStylePreferences) => {
    setSubmitting(true)
    setSubmitError('')
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current)
    }
    const activeAnonId =
      authStatus === 'authenticated'
        ? null
        : anonId || getStoredAnonId() || getOrCreateAnonId()
    const activeSessionId = quizSessionId || getStoredQuizSessionId()

    try {
      const res = await fetch('/api/quiz/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stream: quizState.stream || 'Any',
          selectedSectors: quizState.selectedSectors,
          selectedTags: quizState.selectedTags,
          workStylePreferences: finalPrefs,
          anonymousId: activeAnonId,
          quizSessionId: activeSessionId,
        }),
      })
      const data = await res.json()
      if (!res.ok || !Array.isArray(data.recommendations)) {
        throw new Error(data.error || 'Could not calculate career matches')
      }

      if (data.quizSessionId) {
        setStoredQuizSessionId(data.quizSessionId)
      }

      const payloadToStore = {
        ...data,
        anonymousId: data.anonymousId ?? activeAnonId ?? undefined,
        createdAt: new Date().toISOString(),
      }
      const serializedResults = JSON.stringify(payloadToStore)
      try {
        for (let i = sessionStorage.length - 1; i >= 0; i--) {
          const k = sessionStorage.key(i)
          if (k && k.startsWith('12kebaad_emailed_')) sessionStorage.removeItem(k)
        }
        for (let i = localStorage.length - 1; i >= 0; i--) {
          const k = localStorage.key(i)
          if (k && (k.startsWith('12kebaad_emailed_') || k.startsWith('12kb_persisted_'))) {
            localStorage.removeItem(k)
          }
        }
      } catch {
        // ignore storage errors
      }
      localStorage.setItem(QUIZ_RESULTS_KEY, serializedResults)
      localStorage.setItem('quiz_results', serializedResults)
      sessionStorage.setItem(QUIZ_RESULTS_KEY, serializedResults)

      const stateToken = encodeQuizStateToken({
        stream: quizState.stream || 'Any',
        selectedSectors: quizState.selectedSectors,
        selectedTags: quizState.selectedTags,
        workStylePreferences: finalPrefs,
      })
      router.push(stateToken ? `/results?q=${encodeURIComponent(stateToken)}` : '/results')
    } catch (err: unknown) {
      console.error(err)
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      setSubmitError(message)
      setSubmitting(false)
      vibeLockRef.current = false
    }
  }

  const handleVibeSelect = (
    key: keyof WorkStylePreferences,
    value: string
  ) => {
    if (vibeLockRef.current || submitting) return
    vibeLockRef.current = true

    const updatedPrefs: WorkStylePreferences = {
      ...quizState.workStylePreferences,
      [key]: value,
    }
    setQuizState((prev) => ({
      ...prev,
      workStylePreferences: updatedPrefs,
    }))

    setTimeout(() => {
      if (vibeIndex < VIBE_QUESTIONS.length - 1) {
        setVibeIndex((prev) => prev + 1)
        vibeLockRef.current = false
      } else {
        submitQuiz(updatedPrefs)
      }
    }, 250)
  }

  if (!hydrated) {
    return null
  }

  const step = quizState.currentStep
  const currentVibe = VIBE_QUESTIONS[vibeIndex]
  const currentVibeChoice = quizState.workStylePreferences[currentVibe?.key]

  return (
    <div className="quiz-funnel-shell">
      {/* Shared Top Progress Header (Steps 1–3) */}
      <header className="quiz-progress-header">
        <div className="quiz-progress-top-row">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 3 && vibeIndex > 0) {
                  setVibeIndex((v) => v - 1)
                } else {
                  setStep((step - 1) as 1 | 2)
                }
              }}
              className="quiz-back-btn"
              aria-label="Go back"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back
            </button>
          ) : (
            <span className="quiz-brand-pill">12kebaad Career Finder</span>
          )}

          <span className="quiz-step-counter" aria-live="polite">
            Step {step} of 3
          </span>
        </div>

        <progress
          className="quiz-progress-bar"
          max={3}
          value={step}
          aria-label={`Quiz progress: Step ${step} of 3`}
        />
      </header>

      {/* Inline Calculating State */}
      {submitting ? (
        <div className="quiz-calculating-card" role="status" aria-live="polite">
          <Loader2 size={44} className="quiz-spin" aria-hidden="true" />
          <h2 className="quiz-title" style={{ marginTop: '1rem', marginBottom: '0.5rem' }}>
            Ranking your Top 3 Career Matches...
          </h2>
          <p className="quiz-subtitle">
            Scoring all eligible careers across your stream, interests, and work style.
          </p>
        </div>
      ) : (
        <AnimatePresence mode="wait">
          {/* STEP 1: Stream & Education Baseline */}
          {step === 1 && (
            <motion.section
              key="step-1"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="quiz-step-container"
            >
              <div className="quiz-heading-block">
                <h1 className="quiz-title">
                  Which stream are you in (or planning to take)?
                </h1>
                <p className="quiz-subtitle">
                  No sign-up needed. Pick your academic stream to filter eligible careers.
                </p>
              </div>

              <div className="quiz-stream-list">
                {STREAM_OPTIONS.map((opt) => {
                  const isSelected = quizState.stream === opt.id
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectStream(opt.id)}
                      aria-pressed={isSelected}
                      className={`quiz-stream-card ${isSelected ? 'selected' : ''}`}
                    >
                      <div className="quiz-stream-icon" aria-hidden="true">
                        {opt.icon}
                      </div>
                      <div className="quiz-stream-copy">
                        <span className="quiz-stream-label">{opt.label}</span>
                        <span className="quiz-stream-sub">
                          {opt.id === 'Any'
                            ? `Explore all ${careersLabel} career paths without stream restrictions`
                            : opt.subLabel}
                        </span>
                      </div>
                      <div className="quiz-check-circle" aria-hidden="true">
                        {isSelected && <Check size={16} strokeWidth={3} />}
                      </div>
                    </button>
                  )
                })}
              </div>

              <div className="quiz-sticky-footer">
                <div className="quiz-sticky-footer-inner">
                  <button
                    type="button"
                    disabled={!quizState.stream}
                    onClick={() => setStep(2)}
                    className="btn-primary quiz-continue-btn"
                  >
                    Continue to Interests
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.section>
          )}

          {/* STEP 2: Two-Tier Dynamic Interest Funnel */}
          {step === 2 && (
            <motion.section
              key="step-2"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="quiz-step-container"
            >
              <div className="quiz-heading-block">
                <h1 className="quiz-title">What fields spark your curiosity?</h1>
                <p className="quiz-subtitle">
                  Choose <strong>1 to 3 sectors</strong> below, then pick at least{' '}
                  <strong>3 specific interest tags</strong>.
                </p>
              </div>

              {/* Tier 2A: Sector Selection */}
              <div className="quiz-tier-header">
                <h2 className="quiz-tier-title">1. Pick 1–3 Career Sectors</h2>
                <span className="quiz-counter-badge">
                  Selected: {quizState.selectedSectors.length}/3 max
                </span>
              </div>

              {sectorLimitWarning && (
                <p className="quiz-inline-note" role="status">
                  Maximum 3 sectors allowed — tap an active sector to swap it.
                </p>
              )}

              {metaLoading ? (
                <div className="quiz-meta-loading">
                  <Loader2 size={24} className="quiz-spin" aria-hidden="true" />
                  <span>Loading career sectors...</span>
                </div>
              ) : (
                <div className="quiz-sector-grid">
                  {sectors.map((sec) => {
                    const isSelected = quizState.selectedSectors.includes(sec.name)
                    const meta = SECTOR_META[sec.name] || {
                      desc: 'Specialized roles',
                      icon: <Briefcase size={20} />,
                    }
                    return (
                      <button
                        key={sec.name}
                        type="button"
                        onClick={() => toggleSector(sec.name)}
                        aria-pressed={isSelected}
                        className={`quiz-sector-card ${isSelected ? 'selected' : ''}`}
                      >
                        <div className="quiz-sector-top">
                          <span className="quiz-sector-icon" aria-hidden="true">
                            {meta.icon}
                          </span>
                          <span className="quiz-sector-check" aria-hidden="true">
                            {isSelected && <Check size={14} strokeWidth={3} />}
                          </span>
                        </div>
                        <span className="quiz-sector-name">{sec.name}</span>
                        <span className="quiz-sector-desc">{meta.desc}</span>
                      </button>
                    )
                  })}
                </div>
              )}

              {/* Tier 2B: Dynamic Tag Pills */}
              {quizState.selectedSectors.length > 0 && (
                <motion.div
                  ref={tier2BRef}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="quiz-tier2b-box"
                >
                  <div className="quiz-tier-header">
                    <h2 className="quiz-tier-title">2. Pick Your Specific Interests</h2>
                    <span
                      className={`quiz-counter-badge ${
                        quizState.selectedTags.length >= 3 ? 'ready' : ''
                      }`}
                    >
                      Selected: {quizState.selectedTags.length}/3 min
                    </span>
                  </div>

                  <div className="quiz-tag-pills-wrap">
                    {availableTags.map((tag) => {
                      const isSelected = quizState.selectedTags.includes(tag)
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(tag)}
                          aria-pressed={isSelected}
                          className={`quiz-tag-pill ${isSelected ? 'selected' : ''}`}
                        >
                          {tag}
                          {isSelected && <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
                        </button>
                      )
                    })}
                  </div>
                </motion.div>
              )}

              <div className="quiz-sticky-footer">
                <div className="quiz-sticky-footer-inner">
                  <button
                    type="button"
                    disabled={
                      quizState.selectedSectors.length < 1 ||
                      quizState.selectedTags.length < 3
                    }
                    onClick={() => {
                      setVibeIndex(0)
                      setStep(3)
                    }}
                    className="btn-primary quiz-continue-btn"
                  >
                    {quizState.selectedSectors.length < 1
                      ? 'Select at least 1 sector'
                      : quizState.selectedTags.length < 3
                        ? `Pick ${3 - quizState.selectedTags.length} more interest${
                            3 - quizState.selectedTags.length === 1 ? '' : 's'
                          }`
                        : 'Continue to Work Style'}
                    <ArrowRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </motion.section>
          )}

          {/* STEP 3: 6 Binary Vibe & Work-Style Cards */}
          {step === 3 && currentVibe && (
            <motion.section
              key="step-3"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.22 }}
              className="quiz-step-container"
            >
              <div className="quiz-vibe-wrapper">
                {/* Micro-Prompt Header */}
                <div className="quiz-vibe-header">
                  <h1 className="quiz-vibe-microprompt">
                    Tap what sounds more like you
                  </h1>
                  <span className="quiz-vibe-pill">
                    {vibeIndex + 1} / {VIBE_QUESTIONS.length}
                  </span>
                </div>

                {submitError && (
                  <div className="quiz-error-banner" role="alert">
                    {submitError}
                  </div>
                )}

                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentVibe.key}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.2 }}
                    className="quiz-vibe-cards-grid"
                  >
                    {[currentVibe.optionA, currentVibe.optionB].map((option, idx) => {
                      const isSelected = currentVibeChoice === option.value
                      return (
                        <button
                          key={option.value}
                          type="button"
                          onClick={() =>
                            handleVibeSelect(currentVibe.key, option.value)
                          }
                          aria-pressed={isSelected}
                          className={`quiz-vibe-card ${isSelected ? 'selected' : ''}`}
                        >
                          <div className="quiz-vibe-card-top">
                            <span className="quiz-vibe-icon" aria-hidden="true">
                              {option.icon}
                            </span>
                            <span className="quiz-vibe-option-tag">
                              Option {idx === 0 ? 'A' : 'B'}
                            </span>
                          </div>
                          <span className="quiz-vibe-title">{option.title}</span>
                          <span className="quiz-vibe-sub">{option.subtitle}</span>
                        </button>
                      )
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      )}
    </div>
  )
}
