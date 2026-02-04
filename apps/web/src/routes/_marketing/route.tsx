import { createFileRoute, Outlet, Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { redirectIfAuthenticated } from '@/lib/auth'

export const Route = createFileRoute('/_marketing')({
  component: MarketingLayout,
  server: {
    middleware: [redirectIfAuthenticated],
  },
})

function MarketingLayout() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
        <div className="container flex h-14 items-center justify-between">
          <div className="flex items-center gap-2 font-bold">
            <img src="/logo.svg" alt="Logo" className="h-6 w-6" />
            <span>Quiz Hustlers</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link to="/auth/sign-in">
              <Button variant="ghost" size="sm">
                Sign In
              </Button>
            </Link>
            <Link to="/auth/sign-up">
              <Button size="sm">Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t py-6 md:py-0">
        <div className="container flex flex-col items-center justify-between gap-4 md:h-24 md:flex-row">
          <p className="text-center text-sm leading-loose text-muted-foreground md:text-left">
            © 2026 Quiz Hustlers. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  )
}
