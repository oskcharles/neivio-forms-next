import { Link, createFileRoute } from '@tanstack/react-router'
import { Check, PencilLine } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import {
  DEMO_UNITS,
  can,
  currentPerson,
  displayAnswer,
  roleOf,
  useStore,
  type LotRequest,
  type RegisterItem,
  type State,
  type Submission,
  type SubmissionStatus,
} from '#/lib/store'
import { NoAccess, PageHeading, StatusBadge, formatDate } from '#/lib/ui'

export const Route = createFileRoute('/my-submissions')({
  component: MySubmissionsPage,
  validateSearch: (s: Record<string, unknown>): { ref?: string } => ({
    ref: s.ref != null ? String(s.ref) : undefined,
  }),
})

/** Demo resident: the same default unit the fill page starts on. */
const DEMO_UNIT = DEMO_UNITS[0]

function safeDate(iso: string | undefined): string {
  if (!iso || Number.isNaN(Date.parse(iso))) return 'date not recorded'
  return formatDate(iso)
}

/**
 * Lots on a submission. Newer submissions carry lotRequests; older demo
 * records only have the picked item ids in answers (single id or list),
 * so derive from those instead of requiring a demo reset.
 */
function lotsOf(sub: Submission, state: State): LotRequest[] {
  if (sub.lotRequests?.length) return sub.lotRequests
  const answers = sub.answers ?? {}
  const lots: LotRequest[] = []
  for (const f of sub.fieldsSnapshot ?? []) {
    if (f.type !== 'register_pick') continue
    const v = answers[f.id]
    const ids = Array.isArray(v) ? v : v ? [v] : []
    for (const itemId of ids) {
      const item = state.items.find((i) => i.id === itemId)
      lots.push({
        itemId,
        label: item?.label ?? itemId,
        description:
          ids.length === 1 && typeof answers.bike === 'string'
            ? answers.bike
            : '',
      })
    }
  }
  return lots
}

/** Plain words for where a requested lot stands right now. */
function lotState(
  item: RegisterItem | undefined,
  unit: string,
): { text: string; className: string } {
  if (!item)
    return {
      text: 'No longer in the register — ask the office',
      className: 'bg-slate-200 text-slate-700',
    }
  switch (item.status) {
    case 'reserved':
      return item.unit === unit
        ? {
            text: 'Reserved for your unit while the office decides',
            className: 'bg-amber-100 text-amber-900',
          }
        : {
            text: 'Reserved for another unit',
            className: 'bg-amber-100 text-amber-900',
          }
    case 'assigned':
      return item.unit === unit
        ? {
            text: 'Assigned to your unit',
            className: 'bg-blue-100 text-[#0F2D5C]',
          }
        : {
            text: 'Assigned to another unit',
            className: 'bg-slate-200 text-slate-700',
          }
    case 'free':
      return {
        text: 'Released — free for other residents',
        className: 'bg-emerald-100 text-emerald-900',
      }
    case 'lost':
      return {
        text: 'Marked lost by the office',
        className: 'bg-amber-100 text-amber-900',
      }
    case 'retired':
      return {
        text: 'Retired by the office',
        className: 'bg-slate-200 text-slate-700',
      }
  }
}

const STATUS_EXPLAINER: Record<SubmissionStatus, string> = {
  new: 'Sent. Waiting for the office to acknowledge it.',
  acknowledged:
    'The office has seen it and is deciding. Any lots you picked stay reserved for your unit until then.',
  approved: 'Approved by the office.',
  rejected: 'Rejected by the office — the reason is below.',
  done: 'Closed. Nothing more for you to do.',
}

function Timeline({ sub }: { sub: Submission }) {
  const result = sub.registerResult ?? ''
  // A Done record does not store which way the decision went; the
  // register result is the only trace, so fall back to a neutral label.
  const decisionLabel =
    sub.status === 'rejected'
      ? 'Rejected'
      : sub.status === 'approved'
        ? 'Approved'
        : sub.status === 'done' && result.startsWith('Released')
          ? 'Rejected'
          : sub.status === 'done' && /assigned|freed/.test(result)
            ? 'Approved'
            : 'Approved / Rejected'
  const steps = ['New', 'Acknowledged', decisionLabel, 'Done']
  const current =
    sub.status === 'new'
      ? 0
      : sub.status === 'acknowledged'
        ? 1
        : sub.status === 'done'
          ? 3
          : 2
  const rejectedStep = decisionLabel === 'Rejected'

  return (
    <ol
      className="flex items-start"
      aria-label={`Progress: ${steps[current]} (step ${current + 1} of 4)`}
    >
      {steps.map((label, n) => {
        const isCurrent = n === current
        const isPast = n < current
        return (
          <li
            key={label}
            aria-current={isCurrent ? 'step' : undefined}
            className="relative flex flex-1 flex-col items-center text-center"
          >
            {/* Half-connectors: centre-to-centre segments, coloured once
                the step they lead into has been reached. */}
            {n > 0 ? (
              <span
                aria-hidden
                className={`absolute top-3.5 right-1/2 left-0 h-0.5 ${
                  current >= n ? 'bg-[#1A4F8A]' : 'bg-slate-200'
                }`}
              />
            ) : null}
            {n < steps.length - 1 ? (
              <span
                aria-hidden
                className={`absolute top-3.5 right-0 left-1/2 h-0.5 ${
                  current >= n + 1 ? 'bg-[#1A4F8A]' : 'bg-slate-200'
                }`}
              />
            ) : null}
            <span
              className={`relative z-10 flex size-7 items-center justify-center rounded-full border-2 text-xs font-bold ${
                isCurrent
                  ? rejectedStep && n === 2
                    ? 'border-red-700 bg-red-700 text-white ring-4 ring-red-100'
                    : 'border-[#0F2D5C] bg-[#0F2D5C] text-white ring-4 ring-[#C8922A]/30'
                  : isPast
                    ? 'border-[#1A4F8A] bg-[#1A4F8A] text-white'
                    : 'border-slate-300 bg-white text-slate-400'
              }`}
            >
              {isPast ? <Check className="size-4" /> : n + 1}
            </span>
            <span
              className={`mt-1.5 px-1 text-xs leading-tight ${
                isCurrent
                  ? 'font-bold text-[#0F2D5C]'
                  : isPast
                    ? 'font-medium text-slate-700'
                    : 'text-slate-400'
              }`}
            >
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function SubmissionCard({
  sub,
  state,
  highlighted,
}: {
  sub: Submission
  state: State
  highlighted: boolean
}) {
  const lots = lotsOf(sub, state)
  const answers = sub.answers ?? {}
  const otherAnswers = (sub.fieldsSnapshot ?? []).filter(
    (f) => !['requester', 'unit', 'register_pick'].includes(f.type),
  )
  const officeNote = (sub.officeNote ?? '').trim()
  const registerResult = (sub.registerResult ?? '').trim()
  const assignedLots = lots.filter((r) => {
    const item = state.items.find((i) => i.id === r.itemId)
    return item?.status === 'assigned' && item.unit === sub.unit
  })
  const showAssigned =
    (sub.status === 'approved' || sub.status === 'done') &&
    assignedLots.length > 0

  return (
    <Card
      className={
        highlighted ? 'border-2 border-[#C8922A] shadow-md' : undefined
      }
    >
      <CardHeader className="pb-2">
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          {sub.formTitle}
          <StatusBadge status={sub.status} />
          {highlighted ? (
            <span className="rounded-full bg-[#C8922A] px-2.5 py-0.5 text-xs font-bold text-white">
              Just sent
            </span>
          ) : null}
          {sub.editLog?.length ? (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              Edited by office
            </span>
          ) : null}
        </CardTitle>
        <p className="text-xs text-slate-500">
          Reference <span className="font-mono">{sub.ref}</span> · unit{' '}
          {sub.unit} (demo) · sent {safeDate(sub.createdAt)}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-3">
          <Timeline sub={sub} />
          <p className="mt-2.5 text-center text-sm text-slate-700">
            {STATUS_EXPLAINER[sub.status]}
          </p>
        </div>

        {sub.status === 'rejected' ? (
          <div className="rounded-md border border-red-200 bg-red-50 p-3">
            <p className="text-sm font-semibold text-red-900">
              Why it was rejected
            </p>
            <p className="mt-1 text-sm text-red-900">
              {officeNote ||
                'The office did not leave a reason on this record. Please contact the office.'}
            </p>
            {registerResult ? (
              <p className="mt-1 text-sm text-red-900">{registerResult}</p>
            ) : null}
          </div>
        ) : null}

        {showAssigned ? (
          <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3">
            <p className="text-sm font-semibold text-emerald-900">
              Lots now assigned to your unit {sub.unit}:{' '}
              {assignedLots.map((r) => r.label).join(', ')}
            </p>
            {registerResult ? (
              <p className="mt-1 text-sm text-emerald-900">{registerResult}</p>
            ) : null}
          </div>
        ) : sub.status === 'approved' && registerResult ? (
          <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            {registerResult}
          </p>
        ) : null}

        {officeNote && sub.status !== 'rejected' && officeNote !== registerResult ? (
          <div className="rounded-md bg-blue-50 px-3 py-2">
            <p className="text-xs font-semibold tracking-wide text-[#1A4F8A] uppercase">
              Note from the office
            </p>
            <p className="mt-0.5 text-sm text-[#0F2D5C]">{officeNote}</p>
          </div>
        ) : null}

        {sub.editLog?.length ? (
          <div className="rounded-md border border-amber-200 bg-amber-50 p-3">
            <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-900">
              <PencilLine className="size-4" />
              Edited by office — what changed
            </p>
            <p className="mt-0.5 text-xs text-amber-800">
              The condo manager or site staff corrected this submission. You
              do not need to do anything; contact the office if something
              looks wrong.
            </p>
            <ul className="mt-2 space-y-1 text-sm text-amber-900">
              {sub.editLog.map((e, n) => (
                <li key={n}>
                  <span className="text-xs text-amber-700">
                    {safeDate(e.at)}
                  </span>{' '}
                  {e.text}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {lots.length ? (
          <div>
            <p className="text-sm font-semibold text-[#0F2D5C]">
              Lots you requested ({lots.length})
            </p>
            <ul className="mt-2 space-y-2">
              {lots.map((r) => {
                const item = state.items.find((i) => i.id === r.itemId)
                const lot = lotState(item, sub.unit)
                return (
                  <li
                    key={r.itemId}
                    className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-slate-200 bg-white px-3 py-2"
                  >
                    <span className="rounded-full bg-[#0F2D5C] px-2.5 py-0.5 text-xs font-semibold text-white">
                      {item?.label ?? r.label}
                    </span>
                    <span className="text-sm text-slate-800">
                      {r.description || 'No description given'}
                    </span>
                    <span
                      className={`ml-auto rounded-full px-2.5 py-0.5 text-xs font-semibold ${lot.className}`}
                    >
                      {lot.text}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        ) : null}

        {otherAnswers.length ? (
          <div>
            <p className="text-sm font-semibold text-[#0F2D5C]">
              What you sent
            </p>
            <dl className="mt-1 divide-y divide-slate-100">
              {otherAnswers.map((f) => (
                <div
                  key={f.id}
                  className="grid gap-0.5 py-2 sm:grid-cols-[220px_1fr]"
                >
                  <dt className="text-sm font-medium text-slate-500">
                    {f.label}
                  </dt>
                  <dd className="text-sm text-slate-900">
                    {displayAnswer(state, f, answers[f.id])}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

function MySubmissionsPage() {
  const { state } = useStore()
  const { ref } = Route.useSearch()
  const me = currentPerson(state)
  const myUnit = me.unit ?? DEMO_UNIT
  if (!can(state, 'forms.fill')) {
    return (
      <NoAccess
        title="My submissions"
        roleName={roleOf(state, me)?.name ?? 'none'}
        needs="Fill forms"
      />
    )
  }
  const mine = state.submissions
    .filter((s) => s.unit === myUnit)
    .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''))
  const openCount = mine.filter(
    (s) => s.status === 'new' || s.status === 'acknowledged',
  ).length

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeading
        title="My submissions"
        intro={`Resident view (demo) — you are viewing as ${me.name}, unit ${myUnit}. Track each form you sent: where it is, what the office decided, and what happened to the lots you picked. You cannot edit a submission here; contact the office if something is wrong.`}
        action={
          <Button asChild>
            <Link to="/forms">Fill a form</Link>
          </Button>
        }
      />

      {mine.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="font-semibold text-[#0F2D5C]">
            No submissions yet for unit {myUnit} (demo).
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">
            When you send a form, it will appear here so you can follow it
            from New to Done.
          </p>
          <Button asChild className="mt-4">
            <Link to="/forms">Fill a form</Link>
          </Button>
        </div>
      ) : (
        <>
          <p className="text-sm text-slate-600">
            {mine.length} submission{mine.length === 1 ? '' : 's'} for unit{' '}
            {myUnit} (demo)
            {openCount
              ? ` — ${openCount} still with the office.`
              : ' — none waiting on the office.'}{' '}
            Newest first.
          </p>
          {mine.map((sub) => (
            <SubmissionCard
              key={sub.id}
              sub={sub}
              state={state}
              highlighted={ref != null && sub.ref === ref}
            />
          ))}
        </>
      )}
    </div>
  )
}
