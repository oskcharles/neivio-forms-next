import {
  HeadContent,
  Link,
  Outlet,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import { StoreProvider, useStore } from '#/lib/store'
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

const NAV = [
  { to: '/', label: 'Dashboard' },
  { to: '/forms', label: 'Forms' },
  { to: '/my-submissions', label: 'My submissions (resident)' },
  { to: '/registers', label: 'Registers' },
  { to: '/approvals', label: 'Approvals' },
  { to: '/records', label: 'Office records' },
] as const

function Shell() {
  const { state, resetDemo } = useStore()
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
            {NAV.map((n) => (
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
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all demo data to the original seed?'))
                resetDemo()
            }}
            className="ml-auto rounded-md border border-white/30 px-3 py-1.5 text-xs text-blue-100 hover:bg-white/10"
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
        backend; state lives in localStorage. Office edit actions (approvals,
        registers) are shown to everyone in this demo — the real version
        gates them to condo manager / site staff roles; residents only fill
        forms and track their own submissions in My submissions.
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
