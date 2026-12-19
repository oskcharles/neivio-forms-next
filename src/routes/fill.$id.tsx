import { Link, createFileRoute } from '@tanstack/react-router'
import { CheckCircle2 } from 'lucide-react'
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
import {
  DEMO_UNITS,
  can,
  currentPerson,
  roleOf,
  useStore,
  type Answer,
  type LotRequest,
  type Submission,
} from '#/lib/store'
import { FieldInput, NoAccess } from '#/lib/ui'

export const Route = createFileRoute('/fill/$id')({ component: FillPage })

function FillPage() {
  const { id } = Route.useParams()
  const { state, submit } = useStore()
  const form = state.forms.find((f) => f.id === id)
  const me = currentPerson(state)
  const [unitOverride, setUnit] = useState<string | null>(null)
  const unit = me.unit ?? unitOverride ?? DEMO_UNITS[0]
  const [requesterOverride, setRequester] = useState<string | null>(null)
  const requester = requesterOverride ?? me.name
  const [answers, setAnswers] = useState<Record<string, Answer>>({})
  const [errors, setErrors] = useState<string[]>([])
  const [sent, setSent] = useState<Submission | null>(null)
  const [descriptions, setDescriptions] = useState<Record<string, string>>({})

  if (!can(state, 'forms.fill')) {
    return (
      <NoAccess
        title="Fill a form"
        roleName={roleOf(state, me)?.name ?? 'none'}
        needs="Fill forms"
      />
    )
  }

  if (!form) {
    return (
      <div className="space-y-3">
        <h1 className="text-xl font-bold text-[#0F2D5C]">Form not found</h1>
        <Button asChild variant="outline">
          <Link to="/forms">Back to forms</Link>
        </Button>
      </div>
    )
  }

  if (sent) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardContent className="space-y-3 pt-6 text-center">
          <CheckCircle2 className="mx-auto size-10 text-emerald-700" />
          <h1 className="text-xl font-bold text-[#0F2D5C]">Sent to the office</h1>
          <p className="text-sm text-slate-600">
            Reference <strong>{sent.ref}</strong> for unit {sent.unit}. Status:{' '}
            <strong>New</strong> — the office will acknowledge it, then approve or
            reject.
            {sent.lotRequests?.length ? (
              <>
                {' '}
                Lots{' '}
                <strong>
                  {sent.lotRequests.map((r) => r.label).join(', ')}
                </strong>{' '}
                are reserved for your unit while the condo manager or site
                staff decides — nobody else can pick them.
              </>
            ) : null}{' '}
            (Demo: nothing leaves this browser.)
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            {!me.unit || sent.unit === me.unit ? (
              <Button asChild>
                <Link to="/my-submissions" search={{ ref: sent.ref }}>
                  Track this submission
                </Link>
              </Button>
            ) : null}
            {can(state, 'submissions.approve') ||
            can(state, 'submissions.edit') ? (
              <Button asChild variant="outline">
                <Link to="/approvals">See it in Approvals</Link>
              </Button>
            ) : null}
            <Button variant="outline" onClick={() => setSent(null)}>
              Fill again
            </Button>
          </div>
          {me.unit && sent.unit !== me.unit ? (
            <p className="text-xs text-slate-500">
              Demo note: My submissions shows your unit {me.unit}, so this{' '}
              {sent.unit} submission will not appear there.
            </p>
          ) : null}
        </CardContent>
      </Card>
    )
  }

  const handleSubmit = () => {
    const finalAnswers: Record<string, Answer> = { ...answers }
    const problems: string[] = []
    for (const f of form.fields) {
      if (f.type === 'requester') finalAnswers[f.id] = requester
      if (f.type === 'unit') finalAnswers[f.id] = unit
      if (!f.required) continue
      const v = finalAnswers[f.id]
      const empty =
        v === undefined || v === '' || (Array.isArray(v) && v.length === 0)
      if (empty) problems.push(`“${f.label}” must be answered.`)
    }
    // Multi-lot picks: cap + a bicycle description per lot.
    const lotRequests: LotRequest[] = []
    for (const f of form.fields) {
      if (f.type !== 'register_pick') continue
      const v = finalAnswers[f.id]
      const ids = Array.isArray(v) ? v : v ? [v] : []
      const maxPick = Math.max(1, f.maxPick ?? 1)
      if (ids.length > maxPick)
        problems.push(`Pick at most ${maxPick} lots in one submission.`)
      for (const itemId of ids) {
        const item = state.items.find((i) => i.id === itemId)
        if (!item || item.status !== 'free') {
          problems.push(
            `${item?.label ?? 'A picked lot'} is no longer free — please pick another.`,
          )
          continue
        }
        const description = (descriptions[itemId] ?? '').trim()
        if (!description)
          problems.push(`Describe the bicycle for lot ${item.label} (colour and type).`)
        lotRequests.push({ itemId, label: item.label, description })
      }
    }
    setErrors(problems)
    if (problems.length) return
    setSent(
      submit({
        form,
        unit,
        requester,
        answers: finalAnswers,
        lotRequests: lotRequests.length ? lotRequests : undefined,
      }),
    )
    setAnswers({})
    setDescriptions({})
  }

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div>
        <Link to="/forms" className="text-xs font-medium text-[#1A4F8A] underline">
          ← All forms
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#0F2D5C]">
          {form.title}
        </h1>
        {form.description ? (
          <p className="mt-1 text-sm text-slate-600">{form.description}</p>
        ) : null}
        {!form.active ? (
          <p className="mt-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            This form is switched off — residents would not see it. You can still
            test it here.
          </p>
        ) : null}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Who is this for? (demo)</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="fill-name">Your name (demo)</Label>
            <Input
              id="fill-name"
              value={requester}
              onChange={(e) => setRequester(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fill-unit">
              Your unit (demo){me.unit ? ' — fixed to your unit' : ''}
            </Label>
            <Select value={unit} onValueChange={setUnit} disabled={!!me.unit}>
              <SelectTrigger id="fill-unit" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DEMO_UNITS.map((u) => (
                  <SelectItem key={u} value={u}>
                    {u} (demo)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-5 pt-6">
          {form.fields.map((f) => {
            const picked =
              f.type === 'register_pick' && Array.isArray(answers[f.id])
                ? (answers[f.id] as string[])
                : []
            return (
              <div key={f.id} className="space-y-3">
                <FieldInput
                  field={f}
                  state={state}
                  unit={unit}
                  requester={requester}
                  value={
                    answers[f.id] ??
                    (f.type === 'register_held' || f.type === 'register_pick'
                      ? []
                      : '')
                  }
                  onChange={(v) => setAnswers((a) => ({ ...a, [f.id]: v }))}
                />
                {picked.length ? (
                  <div className="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-3">
                    <p className="text-sm font-semibold text-[#0F2D5C]">
                      Your bicycles ({picked.length}) — one description per lot
                    </p>
                    {picked.map((itemId) => {
                      const item = state.items.find((i) => i.id === itemId)
                      return (
                        <div
                          key={itemId}
                          className="grid items-center gap-2 sm:grid-cols-[72px_1fr]"
                        >
                          <Label htmlFor={`desc-${itemId}`}>
                            {item?.label ?? itemId}
                          </Label>
                          <Input
                            id={`desc-${itemId}`}
                            placeholder="Colour and type, e.g. black foldable"
                            value={descriptions[itemId] ?? ''}
                            onChange={(e) =>
                              setDescriptions((d) => ({
                                ...d,
                                [itemId]: e.target.value,
                              }))
                            }
                          />
                        </div>
                      )
                    })}
                  </div>
                ) : null}
              </div>
            )
          })}
          {errors.length ? (
            <div
              role="alert"
              className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800"
            >
              <p className="font-semibold">Please fix:</p>
              <ul className="list-disc pl-5">
                {errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          ) : null}
          <Button className="w-full" onClick={handleSubmit}>
            Send to office
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
