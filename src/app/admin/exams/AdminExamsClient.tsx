'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Plus, UploadCloud, Search, Pencil, Trash2, Check, X } from 'lucide-react'
import { EntranceTestRecord, ExamLevelFilter, parseExamMeta } from '@/lib/examUtils'

const LEVEL_FILTERS: { key: ExamLevelFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'UG', label: 'UG' },
  { key: 'PG', label: 'PG' },
  { key: 'PROFESSIONAL', label: 'Professional' },
]

interface ExamFormState {
  name: string
  fullForm: string
  suitability: string
  eligibility: string
  extraRemarks: string
  typicalExamMonth: string
  officialPortalUrl: string
}

const EMPTY_FORM: ExamFormState = {
  name: '',
  fullForm: '',
  suitability: 'UG – ',
  eligibility: '',
  extraRemarks: '',
  typicalExamMonth: '',
  officialPortalUrl: '',
}

export default function AdminExamsClient({
  initialExams,
}: {
  initialExams: EntranceTestRecord[]
}) {
  const [exams, setExams] = useState<EntranceTestRecord[]>(initialExams)
  const [searchQuery, setSearchQuery] = useState('')
  const [levelFilter, setLevelFilter] = useState<ExamLevelFilter>('ALL')

  // Add modal state
  const [showAddModal, setShowAddModal] = useState(false)
  const [addForm, setAddForm] = useState<ExamFormState>(EMPTY_FORM)
  const [savingAdd, setSavingAdd] = useState(false)

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<ExamFormState>(EMPTY_FORM)
  const [savingEdit, setSavingEdit] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const filteredExams = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return exams.filter((exam) => {
      const meta = parseExamMeta(exam)
      if (levelFilter !== 'ALL' && meta.level !== levelFilter) {
        return false
      }
      if (q) {
        const haystack =
          `${exam.name} ${exam.fullForm} ${exam.suitability} ${exam.eligibility} ${exam.extraRemarks || ''}`.toLowerCase()
        if (!haystack.includes(q)) return false
      }
      return true
    })
  }, [exams, searchQuery, levelFilter])

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault()
    if (savingAdd) return
    setSavingAdd(true)
    setErrorMsg(null)

    try {
      const res = await fetch('/api/admin/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(addForm),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to add exam')
      }
      setExams((prev) => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)))
      setAddForm(EMPTY_FORM)
      setShowAddModal(false)
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add exam')
    } finally {
      setSavingAdd(false)
    }
  }

  const startInlineEdit = (exam: EntranceTestRecord) => {
    setErrorMsg(null)
    setEditingId(exam.id)
    setEditForm({
      name: exam.name,
      fullForm: exam.fullForm,
      suitability: exam.suitability,
      eligibility: exam.eligibility,
      extraRemarks: exam.extraRemarks || '',
      typicalExamMonth: exam.typicalExamMonth || '',
      officialPortalUrl: exam.officialPortalUrl || '',
    })
  }

  const cancelInlineEdit = () => {
    setEditingId(null)
    setEditForm(EMPTY_FORM)
  }

  const handleSaveInlineEdit = async (id: string) => {
    if (savingEdit) return
    setSavingEdit(true)
    setErrorMsg(null)

    try {
      const res = await fetch(`/api/admin/exams/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editForm),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update exam')
      }
      setExams((prev) => prev.map((item) => (item.id === id ? data : item)))
      setEditingId(null)
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update exam')
    } finally {
      setSavingEdit(false)
    }
  }

  const handleDeleteExam = async (exam: EntranceTestRecord) => {
    if (!window.confirm(`Delete "${exam.name}"? This cannot be undone.`)) {
      return
    }
    setDeletingId(exam.id)
    setErrorMsg(null)

    try {
      const res = await fetch(`/api/admin/exams/${exam.id}`, {
        method: 'DELETE',
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete exam')
      }
      setExams((prev) => prev.filter((item) => item.id !== exam.id))
      if (editingId === exam.id) setEditingId(null)
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete exam')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.4rem' }}>Entrance Tests</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Manage UG, PG, and professional entrance exams ({exams.length} total).
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null)
              setShowAddModal(true)
            }}
            className="btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <Plus size={18} /> Add Exam
          </button>
          <Link
            href="/admin/uploads"
            className="btn-secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}
          >
            <UploadCloud size={18} /> Upload via CSV
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div
          style={{
            marginBottom: '1rem',
            padding: '0.85rem 1rem',
            borderRadius: '10px',
            background: 'rgba(239, 68, 68, 0.12)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#ef4444',
            fontSize: '0.9rem',
            fontWeight: 600,
          }}
        >
          {errorMsg}
        </div>
      )}

      {/* Search & Level Filter Bar */}
      <div
        className="glass-panel"
        style={{
          padding: '1.15rem 1.25rem',
          marginBottom: '1.5rem',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.85rem',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 260px', minHeight: '42px' }}>
          <Search
            size={18}
            style={{
              position: 'absolute',
              left: '0.9rem',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exams by name, full form, or suitability..."
            className="form-control"
            style={{ paddingLeft: '2.6rem', height: '42px' }}
          />
        </div>

        <div className="exam-tabs">
          {LEVEL_FILTERS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setLevelFilter(tab.key)}
              className={`exam-tab ${levelFilter === tab.key ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table matching /admin/careers */}
      <div className="glass-panel" style={{ padding: '0', overflow: 'hidden' }}>
        <div style={{ maxHeight: '70vh', overflowY: 'auto', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
            <thead>
              <tr
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  borderBottom: '1px solid var(--glass-border)',
                }}
              >
                <th style={{ textAlign: 'left', padding: '1rem 1.25rem', color: 'var(--text-muted)' }}>
                  EXAM NAME
                </th>
                <th style={{ textAlign: 'left', padding: '1rem 1.25rem', color: 'var(--text-muted)' }}>
                  FULL FORM
                </th>
                <th style={{ textAlign: 'left', padding: '1rem 1.25rem', color: 'var(--text-muted)' }}>
                  SUITABILITY
                </th>
                <th style={{ textAlign: 'left', padding: '1rem 1.25rem', color: 'var(--text-muted)' }}>
                  ELIGIBILITY &amp; REMARKS
                </th>
                <th style={{ textAlign: 'right', padding: '1rem 1.25rem', color: 'var(--text-muted)' }}>
                  ACTIONS
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredExams.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{
                      padding: '2.5rem 1.5rem',
                      textAlign: 'center',
                      color: 'var(--text-muted)',
                    }}
                  >
                    No entrance exams match your filter.
                  </td>
                </tr>
              ) : (
                filteredExams.map((exam) => {
                  const isEditing = editingId === exam.id
                  const meta = parseExamMeta(exam)

                  if (isEditing) {
                    return (
                      <tr
                        key={exam.id}
                        style={{
                          borderBottom: '1px solid var(--glass-border)',
                          background: 'rgba(76, 110, 245, 0.06)',
                        }}
                      >
                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top', minWidth: '140px' }}>
                          <input
                            type="text"
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            className="form-control"
                            placeholder="Exam name"
                          />
                        </td>
                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top', minWidth: '200px' }}>
                          <input
                            type="text"
                            value={editForm.fullForm}
                            onChange={(e) => setEditForm({ ...editForm, fullForm: e.target.value })}
                            className="form-control"
                            placeholder="Full form"
                          />
                        </td>
                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top', minWidth: '210px' }}>
                          <input
                            type="text"
                            value={editForm.suitability}
                            onChange={(e) => setEditForm({ ...editForm, suitability: e.target.value })}
                            className="form-control"
                            placeholder="e.g. UG – Engineering"
                          />
                        </td>
                        <td style={{ padding: '0.85rem 1rem', verticalAlign: 'top', minWidth: '250px' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                            <textarea
                              rows={2}
                              value={editForm.eligibility}
                              onChange={(e) => setEditForm({ ...editForm, eligibility: e.target.value })}
                              className="form-control"
                              placeholder="Eligibility"
                            />
                            <textarea
                              rows={2}
                              value={editForm.extraRemarks}
                              onChange={(e) => setEditForm({ ...editForm, extraRemarks: e.target.value })}
                              className="form-control"
                              placeholder="Extra remarks (optional)"
                            />
                            <input
                              type="text"
                              value={editForm.typicalExamMonth}
                              onChange={(e) => setEditForm({ ...editForm, typicalExamMonth: e.target.value })}
                              className="form-control"
                              placeholder="Typical exam month (e.g. Jan & April)"
                            />
                            <input
                              type="url"
                              value={editForm.officialPortalUrl}
                              onChange={(e) => setEditForm({ ...editForm, officialPortalUrl: e.target.value })}
                              className="form-control"
                              placeholder="Official portal URL (https://...)"
                            />
                          </div>
                        </td>
                        <td style={{ padding: '0.85rem 1rem', textAlign: 'right', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                            <button
                              type="button"
                              onClick={() => handleSaveInlineEdit(exam.id)}
                              disabled={savingEdit}
                              className="btn-primary"
                              style={{ padding: '0.45rem 0.75rem', minHeight: '36px', fontSize: '0.8rem' }}
                            >
                              <Check size={14} /> {savingEdit ? 'Saving' : 'Save'}
                            </button>
                            <button
                              type="button"
                              onClick={cancelInlineEdit}
                              className="btn-secondary"
                              style={{ padding: '0.45rem 0.75rem', minHeight: '36px', fontSize: '0.8rem' }}
                            >
                              <X size={14} /> Cancel
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  }

                  return (
                    <tr key={exam.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                      <td style={{ padding: '1rem 1.25rem', fontWeight: 700, verticalAlign: 'top' }}>
                        <div>{exam.name}</div>
                        <span
                          className={`exam-level-badge ${
                            meta.level === 'UG'
                              ? 'exam-level-badge--ug'
                              : meta.level === 'PROFESSIONAL'
                                ? 'exam-level-badge--pro'
                                : 'exam-level-badge--pg'
                          }`}
                          style={{ marginTop: '0.4rem' }}
                        >
                          {meta.levelLabel}
                        </span>
                      </td>
                      <td style={{ padding: '1rem 1.25rem', color: 'var(--text-muted)', verticalAlign: 'top' }}>
                        {exam.fullForm}
                      </td>
                      <td style={{ padding: '1rem 1.25rem', verticalAlign: 'top', maxWidth: '240px' }}>
                        {exam.suitability}
                      </td>
                      <td style={{ padding: '1rem 1.25rem', verticalAlign: 'top', maxWidth: '300px' }}>
                        <div style={{ fontSize: '0.85rem', marginBottom: exam.extraRemarks ? '0.35rem' : 0 }}>
                          {exam.eligibility}
                        </div>
                        {exam.extraRemarks && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {exam.extraRemarks}
                          </div>
                        )}
                        {(exam.typicalExamMonth || exam.officialPortalUrl) && (
                          <div style={{ fontSize: '0.76rem', color: 'var(--primary)', marginTop: '0.35rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                            {exam.typicalExamMonth && <span>📅 {exam.typicalExamMonth}</span>}
                            {exam.officialPortalUrl && <span>🌐 Portal linked</span>}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '1rem 1.25rem', textAlign: 'right', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem' }}>
                          <button
                            type="button"
                            onClick={() => startInlineEdit(exam)}
                            className="expand-btn"
                            title="Edit Exam"
                          >
                            <Pencil size={14} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExam(exam)}
                            disabled={deletingId === exam.id}
                            className="expand-btn"
                            style={{ color: '#ef4444', borderColor: 'rgba(239,68,68,0.35)' }}
                            title="Delete Exam"
                          >
                            <Trash2 size={14} /> {deletingId === exam.id ? '...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Exam Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-exam-modal-title"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(4px)',
            zIndex: 2000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            className="glass-panel"
            style={{
              width: '100%',
              maxWidth: '560px',
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'var(--bg-card)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1.25rem',
              }}
            >
              <h2 id="add-exam-modal-title" style={{ margin: 0, fontSize: '1.3rem' }}>
                Add New Entrance Exam
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="expand-btn"
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateExam} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Exam Acronym / Name *
                </label>
                <input
                  type="text"
                  required
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                  className="form-control"
                  placeholder="e.g. CUET UG"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Full Form *
                </label>
                <input
                  type="text"
                  required
                  value={addForm.fullForm}
                  onChange={(e) => setAddForm({ ...addForm, fullForm: e.target.value })}
                  className="form-control"
                  placeholder="e.g. Common University Entrance Test (UG)"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Suitability * <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(Prefix with UG –, PG –, or Professional Qualification –)</span>
                </label>
                <input
                  type="text"
                  required
                  value={addForm.suitability}
                  onChange={(e) => setAddForm({ ...addForm, suitability: e.target.value })}
                  className="form-control"
                  placeholder="e.g. UG – University UG programmes"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Eligibility Criteria *
                </label>
                <textarea
                  rows={3}
                  required
                  value={addForm.eligibility}
                  onChange={(e) => setAddForm({ ...addForm, eligibility: e.target.value })}
                  className="form-control"
                  placeholder="e.g. Class 12 pass or appearing from a recognized board."
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Extra Remarks / Exam Pattern
                </label>
                <textarea
                  rows={3}
                  value={addForm.extraRemarks}
                  onChange={(e) => setAddForm({ ...addForm, extraRemarks: e.target.value })}
                  className="form-control"
                  placeholder="Optional overview, subjects, or marking scheme..."
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Typical Exam Month
                  </label>
                  <input
                    type="text"
                    value={addForm.typicalExamMonth}
                    onChange={(e) => setAddForm({ ...addForm, typicalExamMonth: e.target.value })}
                    className="form-control"
                    placeholder="e.g. Jan & April, May"
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Official Portal URL
                  </label>
                  <input
                    type="url"
                    value={addForm.officialPortalUrl}
                    onChange={(e) => setAddForm({ ...addForm, officialPortalUrl: e.target.value })}
                    className="form-control"
                    placeholder="https://jeemain.nta.nic.in"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingAdd} className="btn-primary">
                  {savingAdd ? 'Saving...' : 'Create Exam'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
