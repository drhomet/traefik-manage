import { createFileRoute, Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'
import { Users, Shield, Zap, BarChart3 } from 'lucide-react'

export const Route = createFileRoute('/_marketing/')({ component: LandingPage })

function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,var(--tw-gradient-stops))] from-primary/10 via-background to-background" />
        <div className="container flex flex-col items-center text-center gap-8 py-24 md:py-32 lg:py-40">
          <div className="inline-flex items-center rounded-full border px-4 py-1.5 text-sm text-muted-foreground">
            Built for modern teams
          </div>
          <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            The platform that helps your
            <span className="text-primary"> team ship faster</span>
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            Manage your organization, collaborate with your team, and scale
            with confidence. Everything you need in one place.
          </p>
          <div className="flex gap-4">
            <Link to="/auth/sign-up">
              <Button size="lg">Get Started</Button>
            </Link>
            <Link to="/auth/sign-in">
              <Button variant="outline" size="lg">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container py-20 md:py-28">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Everything you need
          </h2>
          <p className="mt-3 text-muted-foreground max-w-lg mx-auto">
            A complete toolkit designed for teams that need to move fast
            without compromising on quality.
          </p>
        </div>
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <FeatureCard
            icon={Users}
            title="Team Workspaces"
            description="Create dedicated spaces for each team with isolated data and settings."
          />
          <FeatureCard
            icon={Shield}
            title="Role-Based Access"
            description="Owners, admins, and members. Fine-grained permissions keep things organized."
          />
          <FeatureCard
            icon={Zap}
            title="Fast by Default"
            description="Optimized from the ground up for speed with real-time updates."
          />
          <FeatureCard
            icon={BarChart3}
            title="Built-in Analytics"
            description="Track what matters with dashboards and insights out of the box."
          />
        </div>
      </section>

      {/* CTA */}
      <section className="border-t">
        <div className="container flex flex-col items-center text-center gap-6 py-20 md:py-28">
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Ready to get started?
          </h2>
          <p className="max-w-md text-muted-foreground">
            Join thousands of teams already using the platform to ship better
            products, faster.
          </p>
          <Link to="/auth/sign-up">
            <Button size="lg">Create Your Account</Button>
          </Link>
        </div>
      </section>
    </>
  )
}

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: string
}) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border p-6">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <h3 className="font-semibold">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}
