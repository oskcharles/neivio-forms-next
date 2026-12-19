import { createFileRoute } from '@tanstack/react-router'
import { Pencil, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { Textarea } from '#/components/ui/textarea'
import {
  DEMO_UNITS,
  NEXT_STATUSES,
  STATUS_LABELS,
  can,
  currentPerson,
  displayAnswer,
  roleOf,
  useStore,
  type Answer,
  type LotRequest,
  type Submission,
  type SubmissionStatus,
} from '#/lib/store'
import { NoAccess, PageHeading, StatusBadge, formatDate } from '#/lib/ui'

export const Route = createFileRoute('/approvals')({
  component: ApprovalsPage,
  validateSearch: (s: Record<string, unknown>): { edit?: string; sub?: string } => ({
    edit: s.edit != null ? String(s.edit) : undefined,
    sub: s.sub != null ? String(s.sub) : undefined,
  }),
})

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
  const { state, transition, staffEditSubmission } = useStore()
  const search = Route.useSearch()
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['key']>('open')
  const [selectedId, setSelectedId] = useState<string>(search.sub ?? '')
  const [note, setNote] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(search.edit === '1')
  const [editSaved, setEditSaved] = useState('')
  const canApprove = can(state, 'submissions.approve')
  const canEditSub = can(state, 'submissions.edit')
  if (!canApprove && !canEditSub) {
    return (
      <NoAccess
        title="Approvals"
        roleName={roleOf(state, currentPerson(state))?.name ?? 'none'}
        needs="Approve / acknowledge"
      />
    )
  }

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
                      setEditing(false)
                      setEditSaved('')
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
                      {s.editLog?.length ? (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900">
                          Edited by office
                        </span>
                      ) : null}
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
                {selected.editLog?.length ? (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                    Edited by office
                  </span>
                ) : null}
                {canEditSub &&
                (selected.status === 'new' ||
                  selected.status === 'acknowledged') ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="ml-auto"
                    onClick={() => {
                      setEditing((v) => !v)
                      setEditSaved('')
                    }}
                  >
                    <Pencil /> Edit (office)
                  </Button>
                ) : null}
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
              {editSaved ? (
                <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
                  {editSaved}
                </p>
              ) : null}
              {canEditSub &&
              editing &&
              (selected.status === 'new' ||
                selected.status === 'acknowledged') ? (
                <StaffEditPanel
                  key={selected.id}
                  submission={selected}
                  onCancel={() => setEditing(false)}
                  onSave={(patch) => {
                    const err = staffEditSubmission(selected.id, patch)
                    if (!err) {
                      setEditing(false)
                      setEditSaved(
                        'Saved. Reservations updated and the change is in the log below.',
                      )
                    }
                    return err
                  }}
                />
              ) : null}
              {selected.editLog?.length ? (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
                  <p className="text-sm font-semibold text-amber-900">
                    Edited by office — change log
                  </p>
                  <ul className="mt-1.5 space-y-1 text-sm text-amber-900">
                    {selected.editLog.map((e, n) => (
                      <li key={n}>
                        <span className="text-xs text-amber-700">
                          {formatDate(e.at)}
                        </span>{' '}
                        {e.text}
                      </li>
                    ))}
                  </ul>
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
                ) : !canApprove ? (
                  <p className="text-sm text-amber-800">
                    Your role can edit submissions but not approve them —
                    Acknowledge / Approve / Reject needs the “Approve /
                    acknowledge” permission.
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

/**
 * Condo manager / site staff edit of a pending submission. Corrects the
 * record to match reality before a decision: unit, answers, and which
 * lots are requested. Demo has no login — in the real version this panel
 * is gated to office roles; residents never see it.
 */
function StaffEditPanel({
  submission,
  onSave,
  onCancel,
}: {
  submission: Submission
  onSave: (patch: {
    unit: string
    answers: Record<string, Answer>
    lotRequests?: LotRequest[]
  }) => string | null
  onCancel: () => void
}) {
  const { state } = useStore()
  const [unit, setUnit] = useState(submission.unit)
  const [answers, setAnswers] = useState<Record<string, Answer>>(
    structuredClone(submission.answers),
  )
  const [lots, setLots] = useState<LotRequest[]>(
    structuredClone(submission.lotRequests ?? []),
  )
  const [lotSearch, setLotSearch] = useState('')
  const [error, setError] = useState('')

  const pickField = submission.fieldsSnapshot.find(
    (f) => f.type === 'register_pick' && f.onApprove === 'assign',
  )
  const cap = pickField
    ? Math.max(pickField.maxPick ?? 1, submission.lotRequests?.length ?? 0)
    : 0
  const freeLots = pickField
    ? state.items
        .filter(
          (i) =>
            i.registerId === pickField.registerId &&
            i.status === 'free' &&
            !lots.some((r) => r.itemId === i.id) &&
            i.label.toLowerCase().includes(lotSearch.trim().toLowerCase()),
        )
        .sort((a, b) => a.label.localeCompare(b.label))
    : []
  const units = DEMO_UNITS.includes(submission.unit)
    ? DEMO_UNITS
    : [submission.unit, ...DEMO_UNITS]
  const editableFields = submission.fieldsSnapshot.filter(
    (f) =>
      !['register_pick', 'register_held', 'unit', 'requester'].includes(f.type),
  )

  return (
    <div className="space-y-4 rounded-md border border-[#1A4F8A] bg-blue-50 p-4">
      <div>
        <p className="text-sm font-semibold text-[#0F2D5C]">
          Edit submission (office only)
        </p>
        <p className="text-xs text-slate-600">
          For the condo manager or site staff to correct the record before
          deciding. Removed lots are released to free, added lots are
          reserved, and every change is logged. Demo has no login — the real
          version gates this to office roles.
        </p>
      </div>

      <div className="max-w-xs space-y-1.5">
        <Label htmlFor="edit-unit">Unit</Label>
        <Select value={unit} onValueChange={setUnit}>
          <SelectTrigger id="edit-unit" className="w-full bg-white">
            <SelectValue>{unit} (demo)</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {units.map((u) => (
              <SelectItem key={u} value={u}>
                {u} (demo)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {pickField ? (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-[#0F2D5C]">
            Lots requested — {lots.length} of {cap} max
          </p>
          {lots.length === 0 ? (
            <p className="text-sm text-slate-600">
              No lots on this submission. Add a free lot below.
            </p>
          ) : (
            <ul className="space-y-2">
              {lots.map((r) => (
                <li
                  key={r.itemId}
                  className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white p-2"
                >
                  <span className="rounded-full bg-[#0F2D5C] px-2.5 py-0.5 text-xs font-semibold text-white">
                    {r.label}
                  </span>
                  <Input
                    aria-label={`Bicycle description for ${r.label}`}
                    className="min-w-48 flex-1"
                    placeholder="Bicycle description (colour / type)"
                    value={r.description}
                    onChange={(e) =>
                      setLots(
                        lots.map((x) =>
                          x.itemId === r.itemId
                            ? { ...x, description: e.target.value }
                            : x,
                        ),
                      )
                    }
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Remove lot ${r.label}`}
                    onClick={() =>
                      setLots(lots.filter((x) => x.itemId !== r.itemId))
                    }
                  >
                    <X /> Remove
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="space-y-2">
            <Label htmlFor="edit-lot-search">
              Add or swap in a free lot
            </Label>
            <Input
              id="edit-lot-search"
              className="max-w-xs bg-white"
              placeholder="Search free lots, e.g. B-1"
              value={lotSearch}
              onChange={(e) => setLotSearch(e.target.value)}
            />
            {lots.length >= cap ? (
              <p className="text-xs font-medium text-amber-800">
                Cap reached ({cap} lots). Remove one before adding another.
              </p>
            ) : freeLots.length === 0 ? (
              <p className="text-xs text-slate-500">
                No free lots match. A lot that is taken but not recorded must
                be corrected in Registers first.
              </p>
            ) : (
              <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
                {freeLots.map((i) => (
                  <button
                    key={i.id}
                    type="button"
                    className="rounded-full border border-[#0F2D5C] bg-white px-3 py-1 text-sm font-semibold text-[#0F2D5C] hover:bg-[#0F2D5C] hover:text-white"
                    onClick={() =>
                      setLots([
                        ...lots,
                        { itemId: i.id, label: i.label, description: '' },
                      ])
                    }
                  >
                    + {i.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {editableFields.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {editableFields.map((f) => (
            <div key={f.id} className="space-y-1.5">
              <Label htmlFor={`edit-${f.id}`}>{f.label}</Label>
              {f.type === 'select' ? (
                <Select
                  value={typeof answers[f.id] === 'string' ? (answers[f.id] as string) : ''}
                  onValueChange={(v) => setAnswers({ ...answers, [f.id]: v })}
                >
                  <SelectTrigger id={`edit-${f.id}`} className="w-full bg-white">
                    <SelectValue placeholder="Choose">
                      {typeof answers[f.id] === 'string' && answers[f.id]
                        ? (answers[f.id] as string)
                        : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {f.options.map((o) => (
                      <SelectItem key={o} value={o}>
                        {o}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : f.type === 'textarea' ? (
                <Textarea
                  id={`edit-${f.id}`}
                  className="bg-white"
                  rows={3}
                  value={typeof answers[f.id] === 'string' ? (answers[f.id] as string) : ''}
                  onChange={(e) =>
                    setAnswers({ ...answers, [f.id]: e.target.value })
                  }
                />
              ) : f.type === 'checkbox' ? (
                <Select
                  value={answers[f.id] === 'yes' ? 'yes' : 'no'}
                  onValueChange={(v) => setAnswers({ ...answers, [f.id]: v })}
                >
                  <SelectTrigger id={`edit-${f.id}`} className="w-full bg-white">
                    <SelectValue>
                      {answers[f.id] === 'yes' ? 'Yes' : 'No'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="yes">Yes</SelectItem>
                    <SelectItem value="no">No</SelectItem>
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  id={`edit-${f.id}`}
                  className="bg-white"
                  type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'}
                  value={typeof answers[f.id] === 'string' ? (answers[f.id] as string) : ''}
                  onChange={(e) =>
                    setAnswers({ ...answers, [f.id]: e.target.value })
                  }
                />
              )}
            </div>
          ))}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            const err = onSave({
              unit,
              answers,
              lotRequests: pickField ? lots : undefined,
            })
            setError(err ?? '')
          }}
        >
          Save office edit
        </Button>
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
