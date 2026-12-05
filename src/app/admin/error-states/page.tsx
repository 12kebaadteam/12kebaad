'use client'

import { useState } from 'react'
import AdminLayout from '@/components/AdminLayout'
import ServiceErrorScreen, { ServiceErrorType } from '@/components/ServiceErrorScreen'

const ERROR_TABS: { key: ServiceErrorType; label: string; code: string }[] = [
  { key: 'NEON_COMPUTE_LIMIT', label: 'Neon DB Quota', code: 'DB_QUOTA_EXCEEDED' },
  { key: 'RESEND_LIMIT_REACHED', label: 'Resend Daily Cap', code: 'EMAIL_DAILY_CAP' },
  { key: 'AI_CREDITS_EXHAUSTED', label: 'AI Fallback', code: 'SCORING_FALLBACK' },
  { key: 'NOT_FOUND', label: '404 Not Found', code: '404_PAGE_MISSING' },
  { key: 'UNEXPECTED_ERROR', label: 'Runtime Error', code: 'APP_RUNTIME_ERROR' },
]

export default function AdminErrorStatesPage() {
  const [activeType, setActiveType] = useState<ServiceErrorType>('NEON_COMPUTE_LIMIT')
  const [actionLog, setActionLog] = useState<string | null>(null)

  const triggerNotice = (msg: string) => {
    setActionLog(msg)
    setTimeout(() => setActionLog(null), 3000)
  }

  return (
    <AdminLayout>
      <div style={{ marginBottom: '1.75rem' }}>
        <h1 style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>Error &amp; Resilience Screens</h1>
        <p style={{ color: 'var(--text-muted)' }}>
          Preview all 5 branded fallback screens and test their recovery actions in real time.
        </p>
      </div>

      {/* Pill Tabs */}
      <div
        className="glass-panel"
        style={{
          padding: '1rem 1.25rem',
          marginBottom: '1.5rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.85rem',
        }}
      >
        <div className="exam-tabs" role="tablist" aria-label="Select error screen state">
          {ERROR_TABS.map((tab) => {
            const isActive = activeType === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setActiveType(tab.key)
                  setActionLog(null)
                }}
                className={`exam-tab ${isActive ? 'active' : ''}`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {actionLog && (
          <div
            role="status"
            style={{
              padding: '0.55rem 0.9rem',
              borderRadius: '10px',
              background: 'var(--success-badge-bg)',
              border: '1px solid var(--success)',
              color: 'var(--success)',
              fontSize: '0.84rem',
              fontWeight: 700,
            }}
          >
            {actionLog}
          </div>
        )}
      </div>

      {/* Live Preview Canvas */}
      <div
        style={{
          border: '1px dashed var(--border)',
          borderRadius: '24px',
          background: 'var(--bg-main)',
          padding: '1.5rem 1rem',
        }}
      >
        <ServiceErrorScreen
          errorType={activeType}
          onRetry={() =>
            triggerNotice(`Simulated retry / reload handler triggered for ${activeType}.`)
          }
          onDownloadCard={() =>
            triggerNotice('Simulated 9:16 Story Card download fallback triggered.')
          }
          onCopyResults={() =>
            triggerNotice('Simulated Copy Results fallback copied to clipboard.')
          }
          errorMessage="PrismaClientInitializationError: P1001 — Can't reach database server / compute time quota exceeded (preview sample)"
          errorDigest="PREVIEW-DIGEST-2026"
        />
      </div>
    </AdminLayout>
  )
}
