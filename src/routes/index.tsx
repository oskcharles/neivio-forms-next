import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { can, currentPerson, roleOf, useStore } from '#/lib/store'
import { PageHeading, StatusBadge, formatDate } from '#/lib/ui'

export const Route = createFileRoute('/')({ component: Dashboard })

function Dashboard() {
  const { state } = useStore()
  const me = currentPerson(state)
  const myRole = roleOf(state, me)
  const count = (status: string) =>
    state.submissions.filter((s) => s.status === status).length
  const freeItems = state.items.filter((i) => i.status === 'free').length
  const stats: Array<[string, number, string]> = [
    ['New submissions', count('new'), '/approvals'],
    ['Acknowledged, awaiting decision', count('acknowledged'), '/approvals'],
    ['Active forms', state.forms.filter((f) => f.active).length, '/forms'],
    ['Free register items', freeItems, '/registers'],
  ]
  const recent = [...state.submissions]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 5)

  return (
    <div className="space-y-6">
      <PageHeading
        title={can(state, 'records.view') ? 'Management office dashboard' : `Welcome, ${me.name}`}
        intro={`You are viewing as ${me.name} (${myRole?.name ?? 'no role'}${me.unit ? `, unit ${me.unit}` : ''}). Setup order: 1) create roles, 2) assign people, 3) build forms and registers. Switch “Viewing as” in the top bar to test each role.`}
        action={
          can(state, 'roles.manage') ? (
            <Button asChild>
              <Link to="/roles">
                Step 1: Roles (setup) <ArrowRight />
              </Link>
            </Button>
          ) : can(state, 'forms.fill') ? (
            <Button asChild>
              <Link to="/forms">
                Fill a form <ArrowRight />
              </Link>
            </Button>
          ) : undefined
        }
      />

      {can(state, 'records.view') ? (
      <dl className="grid grid-cols-2 divide-slate-200 rounded-lg border border-slate-200 bg-white lg:grid-cols-4 lg:divide-x">
        {stats.map(([label, value, to]) => (
          <div key={label} className="p-4">
            <dt className="text-xs font-medium text-slate-500">{label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums text-[#0F2D5C]">
              {value}
            </dd>
            <Link to={to} className="text-xs font-medium text-[#1A4F8A] underline">
              View
            </Link>
          </div>
        ))}
      </dl>
      ) : (
        <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
          Your role ({myRole?.name ?? 'none'}) sees resident pages only: fill
          forms and track them in My submissions. Office counts and recent
          submissions need the “View office records” permission.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Try the demo loop</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700">
              <li>
                <Link to="/forms" className="font-medium text-[#1A4F8A] underline">
                  Forms
                </Link>{' '}
                — use a template, or open the bicycle form in the builder and
                watch the resident preview update as you type.
              </li>
              <li>Switch “Viewing as” to Demo Resident, fill it in (unit #08-02) and pick a free lot.</li>
              <li>
                <Link to="/approvals" className="font-medium text-[#1A4F8A] underline">
                  Approvals
                </Link>{' '}
                — Acknowledge, then Approve. Approval assigns the lot.
              </li>
              <li>
                <Link to="/registers" className="font-medium text-[#1A4F8A] underline">
                  Registers
                </Link>{' '}
                and{' '}
                <Link to="/records" className="font-medium text-[#1A4F8A] underline">
                  Office records
                </Link>{' '}
                — the lot now shows against the unit.
              </li>
            </ol>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent submissions (demo)</CardTitle>
          </CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-sm text-slate-500">Nothing submitted yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recent.map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-sm"
                  >
                    <span className="font-mono text-xs text-slate-500">{s.ref}</span>
                    <span className="font-medium">{s.formTitle}</span>
                    <span className="text-slate-500">
                      {s.unit} · {formatDate(s.createdAt)}
                    </span>
                    <span className="ml-auto">
                      <StatusBadge status={s.status} />
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
