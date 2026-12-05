'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  Compass,
  Copy,
  Download,
  Home,
  MailWarning,
  RefreshCw,
  ServerCrash,
  Sparkles,
  Zap,
} from 'lucide-react'

export type ServiceErrorType =
  | 'NEON_COMPUTE_LIMIT'
  | 'RESEND_LIMIT_REACHED'
  | 'AI_CREDITS_EXHAUSTED'
  | 'NOT_FOUND'
  | 'UNEXPECTED_ERROR'

export interface ServiceErrorScreenProps {
  errorType: ServiceErrorType
  onRetry?: () => void
  onDownloadCard?: () => void
  onCopyResults?: () => void
  errorMessage?: string
  errorDigest?: string
}

interface ErrorConfig {
  debugCode: string
  badgeLabel: string
  accentVariant: 'amber' | 'blue' | 'slate'
  title: string
  description: string
  icon: React.ReactNode
}

const ERROR_CONFIGS: Record<ServiceErrorType, ErrorConfig> = {
  NEON_COMPUTE_LIMIT: {
    debugCode: 'DB_QUOTA_EXCEEDED',
    badgeLabel: 'High Traffic Notice',
    accentVariant: 'amber',
    title: 'We’re experiencing unusually high traffic right now',
    description:
      'Our database compute capacity is temporarily paused due to a surge in student visits. Your 60-second Career Match quiz continues to work offline without interruption.',
    icon: <ServerCrash size={28} aria-hidden="true" />,
  },
  RESEND_LIMIT_REACHED: {
    debugCode: 'EMAIL_DAILY_CAP',
    badgeLabel: 'Email Delivery Paused',
    accentVariant: 'amber',
    title: 'Results Unlocked — Email Delivery Paused',
    description:
      'Your Top 3 career matches and roadmaps are saved right on your screen. Daily email delivery has reached today’s limit, so save your 9:16 Story Card or copy your results below.',
    icon: <MailWarning size={28} aria-hidden="true" />,
  },
  AI_CREDITS_EXHAUSTED: {
    debugCode: 'SCORING_FALLBACK',
    badgeLabel: 'Deterministic Engine',
    accentVariant: 'blue',
    title: 'Instant Match Mode Active',
    description:
      'Our core 365+ career matching engine is running in direct deterministic mode—delivering instant, unbiased salary, exam, and stream recommendations with full accuracy.',
    icon: <Zap size={28} aria-hidden="true" />,
  },
  NOT_FOUND: {
    debugCode: '404_PAGE_MISSING',
    badgeLabel: 'Page Not Found',
    accentVariant: 'blue',
    title: 'This career or page has moved',
    description:
      'The link you followed may be outdated or removed. Jump right back into our 60-second career test or explore our updated directories below.',
    icon: <Compass size={28} aria-hidden="true" />,
  },
  UNEXPECTED_ERROR: {
    debugCode: 'APP_RUNTIME_ERROR',
    badgeLabel: 'Unexpected Issue',
    accentVariant: 'amber',
    title: 'Something went sideways',
    description:
      'An unexpected error interrupted this page. Try reloading the page or head back to the home screen—your saved quiz progress remains safe in your browser.',
    icon: <AlertTriangle size={28} aria-hidden="true" />,
  },
}

export default function ServiceErrorScreen({
  errorType,
  onRetry,
  onDownloadCard,
  onCopyResults,
  errorMessage,
  errorDigest,
}: ServiceErrorScreenProps) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const [showDebug, setShowDebug] = useState(false)

  const config = ERROR_CONFIGS[errorType] || ERROR_CONFIGS.UNEXPECTED_ERROR

  const handleRetry = () => {
    if (onRetry) {
      onRetry()
      return
    }
    try {
      router.refresh()
    } catch {
      if (typeof window !== 'undefined') window.location.reload()
    }
  }

  const handleReload = () => {
    if (onRetry) {
      onRetry()
      return
    }
    if (typeof window !== 'undefined') {
      window.location.reload()
    }
  }

  const handleCopyFallback = async () => {
    if (onCopyResults) {
      onCopyResults()
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
      return
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        const shareText =
          typeof window !== 'undefined'
            ? `My 12kebaad Career Results: ${window.location.origin}/results — Take the 60s test at https://12kebaad.in/quiz`
            : 'Take the 60s career test at https://12kebaad.in/quiz'
        await navigator.clipboard.writeText(shareText)
        setCopied(true)
        setTimeout(() => setCopied(false), 2500)
      } catch {
        // ignore clipboard permission errors
      }
    }
  }

  return (
    <div className="service-error-wrapper">
      <div className={`service-error-card service-error-card--${config.accentVariant}`}>
        <div className="service-error-top">
          <div className={`service-error-icon service-error-icon--${config.accentVariant}`}>
            {config.icon}
          </div>
          <span
            className={`exam-level-badge ${
              config.accentVariant === 'amber' ? 'exam-level-badge--ug' : 'exam-level-badge--pro'
            }`}
          >
            {config.badgeLabel}
          </span>
        </div>

        <h1 className="service-error-title">{config.title}</h1>
        <p className="service-error-desc">{config.description}</p>

        {/* Scenario-specific Action Buttons */}
        <div className="service-error-actions">
          {errorType === 'NEON_COMPUTE_LIMIT' && (
            <>
              <button type="button" onClick={handleRetry} className="btn-primary">
                <RefreshCw size={16} aria-hidden="true" />
                Try Again
              </button>
              <Link href="/quiz" className="btn-secondary">
                <Sparkles size={16} aria-hidden="true" />
                Take the Offline 60s Quiz
              </Link>
            </>
          )}

          {errorType === 'RESEND_LIMIT_REACHED' && (
            <>
              {onDownloadCard ? (
                <button type="button" onClick={onDownloadCard} className="btn-primary">
                  <Download size={16} aria-hidden="true" />
                  Download Story Card
                </button>
              ) : (
                <Link href="/results" className="btn-primary">
                  <Download size={16} aria-hidden="true" />
                  Download Story Card
                </Link>
              )}
              <button type="button" onClick={handleCopyFallback} className="btn-secondary">
                {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied ? 'Copied Results!' : 'Copy Results'}
              </button>
            </>
          )}

          {errorType === 'AI_CREDITS_EXHAUSTED' && (
            <>
              <Link href="/quiz" className="btn-primary">
                <Sparkles size={16} aria-hidden="true" />
                Take 60s Career Quiz
              </Link>
              <Link href="/results" className="btn-secondary">
                View Results
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </>
          )}

          {errorType === 'NOT_FOUND' && (
            <div className="service-error-quick-links">
              <Link href="/quiz" className="btn-primary">
                <Sparkles size={16} aria-hidden="true" />
                60s Career Quiz
              </Link>
              <Link href="/careers" className="btn-secondary">
                Browse Careers
              </Link>
              <Link href="/colleges" className="btn-secondary">
                Top Colleges
              </Link>
              <Link href="/exams" className="btn-secondary">
                Entrance Exams
              </Link>
            </div>
          )}

          {errorType === 'UNEXPECTED_ERROR' && (
            <>
              <button type="button" onClick={handleReload} className="btn-primary">
                <RefreshCw size={16} aria-hidden="true" />
                Reload Page
              </button>
              <Link href="/" className="btn-secondary">
                <Home size={16} aria-hidden="true" />
                Back to Home
              </Link>
            </>
          )}
        </div>

        {/* Expandable Technical Debug Details for UNEXPECTED_ERROR */}
        {errorType === 'UNEXPECTED_ERROR' && (
          <div className="service-error-debug-wrap">
            <button
              type="button"
              onClick={() => setShowDebug((prev) => !prev)}
              className="service-error-debug-toggle"
              aria-expanded={showDebug}
            >
              <span>Technical Debug Details</span>
              <ChevronDown
                size={15}
                aria-hidden="true"
                style={{
                  transform: showDebug ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              />
            </button>

            {showDebug && (
              <div className="service-error-debug-box">
                <div>
                  <strong>Code:</strong> {config.debugCode}
                </div>
                {errorDigest && (
                  <div>
                    <strong>Digest:</strong> {errorDigest}
                  </div>
                )}
                <div>
                  <strong>Message:</strong>{' '}
                  {errorMessage?.trim() || 'No additional runtime message provided.'}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Subtle Monospace Footer Badge */}
        <div className="service-error-footer">
          <span className="service-error-code-pill">ERROR_CODE: {config.debugCode}</span>
        </div>
      </div>
    </div>
  )
}
