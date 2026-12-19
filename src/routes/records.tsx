import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import {
  DEMO_UNITS,
  can,
  currentPerson,
  roleOf,
  STATUS_LABELS,
  displayAnswer,
  useStore,
  type SubmissionStatus,
} from '#/lib/store'
import {
  ItemStatusBadge,
  NoAccess,
  PageHeading,
  StatusBadge,
  formatDate,
} from '#/lib/ui'

export const Route = createFileRoute('/records')({ component: RecordsPage })

function RecordsPage() {
  const { state } = useStore()
  const [search, setSearch] = useState('')
  const [unit, setUnit] = useState('all')
  const [status, setStatus] = useState('all')

  if (!can(state, 'records.view')) {
    return (
      <NoAccess
        title="Office records"
        roleName={roleOf(state, currentPerson(state))?.name ?? 'none'}
        needs="View office records"
      />
    )
  }

  const q = search.trim().toLowerCase()
  const submissions = state.submissions
    .filter((s) => unit === 'all' || s.unit === unit)
    .filter((s) => status === 'all' || s.status === status)
    .filter(
      (s) =>
        !q ||
        [s.ref, s.formTitle, s.requester, s.unit, s.officeNote, s.registerResult]
          .join(' ')
          .toLowerCase()
          .includes(q) ||
        s.fieldsSnapshot.some((f) =>
          displayAnswer(state, f, s.answers[f.id]).toLowerCase().includes(q),
        ) ||
        (s.lotRequests ?? []).some((r) =>
          `${r.label} ${r.description}`.toLowerCase().includes(q),
        ),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  const holdings = state.items
    .filter((i) => (i.status === 'assigned' || i.status === 'reserved') && i.unit)
    .filter((i) => unit === 'all' || i.unit === unit)
    .filter(
      (i) =>
        !q ||
        `${i.label} ${i.unit} ${state.registers.find((r) => r.id === i.registerId)?.name ?? ''}`
          .toLowerCase()
          .includes(q),
    )
    .sort((a, b) => (a.unit ?? '').localeCompare(b.unit ?? ''))

  return (
    <div className="space-y-6">
      <PageHeading
        title="Office records"
        intro="Search every submission and see what each unit holds across registers. Records belong to the unit, not the person."
      />

      <div className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="rec-search">Search</Label>
          <Input
            id="rec-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ref, form, name, lot, keyword…"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rec-unit">Unit (demo)</Label>
          <Select value={unit} onValueChange={setUnit}>
            <SelectTrigger id="rec-unit" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All units</SelectItem>
              {DEMO_UNITS.map((u) => (
                <SelectItem key={u} value={u}>
                  {u} (demo)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rec-status">Submission status</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger id="rec-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {(Object.keys(STATUS_LABELS) as SubmissionStatus[]).map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            Submissions ({submissions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {submissions.length === 0 ? (
            <p className="text-sm text-slate-500">
              No submissions match. Clear the search or filters.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ref</TableHead>
                  <TableHead>Form</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>From</TableHead>
                  <TableHead>Sent</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Register result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {submissions.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell className="font-mono text-xs">{s.ref}</TableCell>
                    <TableCell className="font-medium">{s.formTitle}</TableCell>
                    <TableCell>{s.unit}</TableCell>
                    <TableCell>{s.requester}</TableCell>
                    <TableCell className="text-slate-600">
                      {formatDate(s.createdAt)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={s.status} />
                      {s.editLog?.length ? (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                          Edited by office
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {s.registerResult || '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            What units hold or have reserved ({holdings.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {holdings.length === 0 ? (
            <p className="text-sm text-slate-500">
              No register items are assigned under these filters.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Unit</TableHead>
                  <TableHead>Register</TableHead>
                  <TableHead>Item</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {holdings.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell className="font-semibold">{i.unit}</TableCell>
                    <TableCell>
                      {state.registers.find((r) => r.id === i.registerId)?.name ??
                        '—'}
                    </TableCell>
                    <TableCell className="font-semibold">{i.label}</TableCell>
                    <TableCell>
                      <ItemStatusBadge status={i.status} />
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {[
                        Object.values(i.data).filter(Boolean).join(', '),
                        i.officeNote ? `Office: ${i.officeNote}` : '',
                        i.history?.length
                          ? `Last: ${i.history[i.history.length - 1].text}`
                          : '',
                      ]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
