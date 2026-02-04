import { createFileRoute } from '@tanstack/react-router'

import data from '@/components/new-dashboard/data.json'
import { SectionCards } from '@/components/new-dashboard/section-cards'
import { ChartAreaInteractive } from '@/components/new-dashboard/chart-area-interactive'
import { DashboardTable } from '@/components/new-dashboard/dashboard-table'

export const Route = createFileRoute('/_dashboard/dashboard/')({
  component: DashboardHome,
})

function DashboardHome() {
  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      <SectionCards />
      <div className="px-4 lg:px-6">
        <ChartAreaInteractive />
      </div>
      <div className="min-h-[100vh] flex-1 rounded-xl bg-muted/50 md:min-h-min">
        <DashboardTable data={data} />
      </div>
    </div>
  )
}
