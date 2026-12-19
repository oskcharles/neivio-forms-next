import { useEffect } from 'react'
import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import {
  StoreProvider,
  can,
  currentPerson,
  roleOf,
  useStore,
  type Permission,
} from '#/lib/store'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Neivio Forms Next — prototype (demo data)' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
  component: RootLayout,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

const NAV: Array<{
  to: string
  label: string
  needs?: Permission[]
}> = [
  { to: '/', label: 'Dashboard' },
  { to: '/roles', label: 'Roles (setup)' },
  { to: '/forms', label: 'Forms', needs: ['forms.edit', 'forms.fill'] },
  { to: '/my-submissions', label: 'My submissions', needs: ['forms.fill'] },
  { to: '/registers', label: 'Registers', needs: ['registers.manage'] },
  {
    to: '/approvals',
    label: 'Approvals',
    needs: ['submissions.approve', 'submissions.edit'],
  },
  { to: '/records', label: 'Office records', needs: ['records.view'] },
]

function Shell() {
  const { state, resetDemo, setCurrentPerson } = useStore()
  const me = currentPerson(state)
  const myRole = roleOf(state, me)
  // Demo deep link: ?as=person-resident switches the Viewing-as person
  // (used for screenshots/testing each role).
  useEffect(() => {
    const as = new URLSearchParams(window.location.search).get('as')
    if (as && as !== me.id && state.people.some((p) => p.id === as))
      setCurrentPerson(as)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const nav = NAV.filter(
    (n) => !n.needs || n.needs.some((perm) => can(state, perm)),
  )
  const newCount = state.submissions.filter((s) => s.status === 'new').length
  return (
    <div className="min-h-screen bg-[#F6F8FB] font-sans text-slate-900">
      <div className="bg-[#C8922A] px-4 py-1.5 text-center text-xs font-semibold text-white">
        DEMO DATA — prototype only. No real residents, units or lots. Changes
        save in this browser only.
      </div>
      <header className="bg-[#0F2D5C] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="text-lg font-extrabold tracking-tight">
            neivio <span className="font-semibold text-blue-200">forms next</span>
          </Link>
          <nav className="flex flex-wrap items-center gap-1 text-sm">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                activeOptions={{ exact: n.to === '/' }}
                className="rounded-md px-3 py-1.5 text-blue-100 hover:bg-white/10 hover:text-white"
                activeProps={{ className: 'bg-white/15 font-semibold text-white' }}
              >
                {n.label}
                {n.to === '/approvals' && newCount > 0 ? (
                  <span className="ml-1.5 rounded-full bg-[#C8922A] px-1.5 py-0.5 text-[11px] font-bold text-white">
                    {newCount} new
                  </span>
                ) : null}
              </Link>
            ))}
          </nav>
          <label className="ml-auto flex items-center gap-2 text-xs text-blue-100">
            Viewing as (demo)
            <select
              value={me.id}
              aria-label="Viewing as (demo role switcher)"
              onChange={(e) => setCurrentPerson(e.target.value)}
              className="h-8 max-w-56 rounded-md border border-white/30 bg-[#0F2D5C] px-2 text-xs text-white"
            >
              {state.people.map((person) => {
                const r = roleOf(state, person)
                return (
                  <option key={person.id} value={person.id}>
                    {person.name} — {r?.name ?? 'no role'}
                    {person.unit ? ` (${person.unit})` : ''}
                  </option>
                )
              })}
            </select>
            {myRole ? (
              <span className="hidden rounded-full bg-white/15 px-2 py-1 font-semibold text-white sm:inline">
                {myRole.name}
              </span>
            ) : null}
          </label>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all demo data to the original seed?'))
                resetDemo()
            }}
            className="rounded-md border border-white/30 px-3 py-1.5 text-xs text-blue-100 hover:bg-white/10"
          >
            Reset demo data
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-7xl px-4 pb-8 text-xs text-slate-500">
        Neivio Forms Next prototype — TanStack Start + shadcn. No login, no
        backend; state lives in localStorage. Roles are created first under
        Roles (setup) and the “Viewing as” switcher is demo only — anyone can
        switch to Admin here. The real version needs login and backend
        enforcement of each role’s permissions.
      </footer>
    </div>
  )
}

function RootLayout() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}
