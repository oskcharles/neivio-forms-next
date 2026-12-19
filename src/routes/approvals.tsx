import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import {
  NEXT_STATUSES,
  STATUS_LABELS,
  displayAnswer,
  useStore,
  type SubmissionStatus,
} from '#/lib/store'
import { PageHeading, StatusBadge, formatDate } from '#/lib/ui'

export const Route = createFileRoute('/approvals')({ component: ApprovalsPage })

const FILTERS: Array<{ key: SubmissionStatus | 'open' | 'all'; label: string }> = [
  { key: 'open', label: 'Open (New + Acknowledged)' },
  { key: 'new', label: 'New' },
  { key: 'acknowledged', label: 'Acknowledged' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'done', label: 'Done' },
  { key: 'all', label: 'All' },
]

const ACTION_LABELS: Record<SubmissionStatus, string> = {
  new: 'Mark new',
  acknowledged: 'Acknowledge',
  approved: 'Approve',
  rejected: 'Reject',
  done: 'Mark done',
}

function ApprovalsPage() {
  const { state, transition } = useStore()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('open')
  const [selectedId, setSelectedId] = useState<string>('')
  const [note, setNote] = useState<string | null>(null)
  const [error, setError] = useState('')

  const queue = state.submissions
    .filter((s) =>
      filter === 'all'
        ? true
        : filter === 'open'
          ? s.status === 'new' || s.status === 'acknowledged'
          : s.status === filter,
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))

  const selected =
    queue.find((s) => s.id === selectedId) ??
    state.submissions.find((s) => s.id === selectedId) ??
    queue[0]

  const act = (next: SubmissionStatus) => {
    if (!selected) return
    if (next === 'rejected' && !(note ?? '').trim()) {
      setError('Give a reason for rejecting — it is shown to the resident, and any reserved lots are released.')
      return
    }
    const err = transition(selected.id, next, note ?? selected.officeNote)
    setError(err ?? '')
    if (!err) setNote(null)
  }

  // What approving would do to registers — shown before the office clicks.
  const approveEffects = selected
    ? selected.fieldsSnapshot
        .filter((f) => f.onApprove !== 'none' && f.registerId)
        .map((f) => {
          const reg = state.registers.find((r) => r.id === f.registerId)
          const value = displayAnswer(state, f, selected.answers[f.id])
          return f.onApprove === 'assign'
            ? `Assign ${reg?.name ?? 'register'} ${value} to ${selected.unit}`
            : `Free ${reg?.name ?? 'register'} ${value} from ${selected.unit}`
        })
    : []

  return (
    <div className="space-y-6">
      <PageHeading
        title="Approvals"
        intro="A queue with explicit steps: New → Acknowledged → Approved or Rejected → Done. Approving fires the register assignment shown in the detail panel."
      />

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <Button
            key={f.key}
            size="sm"
            variant={filter === f.key ? 'default' : 'outline'}
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
        <div>
          {queue.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
              Nothing in this queue. Fill a form as a resident to create one.
            </p>
          ) : (
            <ul className="space-y-2">
              {queue.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(s.id)
                      setNote(null)
                      setError('')
                    }}
                    className={`w-full rounded-lg border p-3 text-left ${
                      selected?.id === s.id
                        ? 'border-[#1A4F8A] bg-blue-50'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono text-xs text-slate-500">{s.ref}</span>
                      <StatusBadge status={s.status} />
                      <span className="ml-auto text-xs text-slate-500">
                        {formatDate(s.createdAt)}
                      </span>
                    </span>
                    <span className="mt-1 block font-semibold text-slate-900">
                      {s.formTitle}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {s.requester} · unit {s.unit}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {selected ? (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                {selected.ref} — {selected.formTitle}
                <StatusBadge status={selected.status} />
              </CardTitle>
              <p className="text-xs text-slate-500">
                {selected.requester} · unit {selected.unit} · sent{' '}
                {formatDate(selected.createdAt)}
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              {selected.lotRequests?.length ? (
                <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                  <p className="text-sm font-semibold text-[#0F2D5C]">
                    Lots requested for unit {selected.unit} (
                    {selected.lotRequests.length})
                    {selected.status === 'new' ||
                    selected.status === 'acknowledged'
                      ? ' — reserved while you decide'
                      : ''}
                  </p>
                  <ul className="mt-2 space-y-1 text-sm text-slate-800">
                    {selected.lotRequests.map((r) => (
                      <li key={r.itemId} className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-[#0F2D5C] px-2.5 py-0.5 text-xs font-semibold text-white">
                          {r.label}
                        </span>
                        <span>{r.description || 'No description given'}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-slate-500">
                    Approve assigns all lots to {selected.unit}. Reject releases
                    them back to free for other residents.
                  </p>
                </div>
              ) : null}
              <dl className="divide-y divide-slate-100">
                {selected.fieldsSnapshot.map((f) => (
                  <div key={f.id} className="grid gap-0.5 py-2 sm:grid-cols-[220px_1fr]">
                    <dt className="text-sm font-medium text-slate-500">{f.label}</dt>
                    <dd className="text-sm text-slate-900">
                      {displayAnswer(state, f, selected.answers[f.id])}
                    </dd>
                  </div>
                ))}
              </dl>

              {selected.registerResult ? (
                <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                  Done for the unit: {selected.registerResult}
                </p>
              ) : approveEffects.length &&
                selected.status === 'acknowledged' ? (
                <p className="rounded-md bg-blue-50 px-3 py-2 text-sm text-[#0F2D5C]">
                  Approving will: {approveEffects.join('; ')}.
                </p>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="office-note">Note to resident</Label>
                <Textarea
                  id="office-note"
                  rows={3}
                  value={note ?? selected.officeNote}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Shown to the resident with the decision. Required when rejecting."
                />
              </div>

              {error ? (
                <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
                  {error}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2">
                {NEXT_STATUSES[selected.status].length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Done — no further steps. The record stays in Office records.
                  </p>
                ) : (
                  NEXT_STATUSES[selected.status].map((next) => (
                    <Button
                      key={next}
                      variant={next === 'rejected' ? 'destructive' : 'default'}
                      onClick={() => act(next)}
                    >
                      {ACTION_LABELS[next]}
                    </Button>
                  ))
                )}
                <span className="text-xs text-slate-500">
                  Next step from {STATUS_LABELS[selected.status]} only — no
                  jumping states.
                </span>
              </div>
            </CardContent>
          </Card>
        ) : (
          <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
            Select a submission to review it.
          </p>
        )}
      </div>
    </div>
  )
}
