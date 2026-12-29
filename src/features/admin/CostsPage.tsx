import { useState } from 'react'
import { DataTable } from '@/components/DataTable'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { QueryBoundary } from '@/components/QueryBoundary'
import { TextField } from '@/components/fields'
import { useAdminList, type MonthlyCost, type UserCost } from '@/features/admin/hooks'

const usd = (value: number) => `$${value.toFixed(2)}`

export function CostsPage() {
  const [month, setMonth] = useState('')
  const [offset, setOffset] = useState(0)
  const [userOffset, setUserOffset] = useState(0)
  const monthly = useAdminList<MonthlyCost>('/admin/costs', {}, offset)
  const perUser = useAdminList<UserCost>('/admin/costs/users', { month }, userOffset)

  return (
    <>
      <PageHeader
        title="Costs"
        intro="What research costs to run: model calls, searches and page reads."
      />
      <div className="grid gap-6">
        <section aria-labelledby="monthly" className="grid gap-3">
          <h2 id="monthly" className="text-lg font-medium">
            By month
          </h2>
          <QueryBoundary query={monthly} label="Loading costs…">
            {({ items, meta }) =>
              items.length === 0 ? (
                <EmptyState title="No costs yet" />
              ) : (
                <>
                  <DataTable
                    caption="Cost by month"
                    rows={items}
                    rowKey={(row) => row.month}
                    columns={[
                      { header: 'Month', cell: (row) => row.month },
                      { header: 'Cost', cell: (row) => usd(row.cost_usd) },
                      { header: 'Model calls', cell: (row) => row.model_calls },
                      { header: 'Searches', cell: (row) => row.search_calls },
                      { header: 'Page credits', cell: (row) => row.firecrawl_credits },
                      { header: 'Unpriced calls', cell: (row) => row.unpriced_calls },
                    ]}
                  />
                  <Pagination meta={meta} onOffset={setOffset} />
                </>
              )
            }
          </QueryBoundary>
        </section>
        <section aria-labelledby="by-user" className="grid gap-3">
          <h2 id="by-user" className="text-lg font-medium">
            By user
          </h2>
          <TextField
            label="Month"
            type="month"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value)
              setUserOffset(0)
            }}
          />
          <QueryBoundary query={perUser} label="Loading costs…">
            {({ items, meta }) =>
              items.length === 0 ? (
                <EmptyState title="No costs for this month" />
              ) : (
                <>
                  <DataTable
                    caption="Cost by user"
                    rows={items}
                    rowKey={(row) => row.user_id}
                    columns={[
                      { header: 'User', cell: (row) => row.email },
                      { header: 'Cost', cell: (row) => usd(row.cost_usd) },
                      { header: 'Model calls', cell: (row) => row.model_calls },
                      { header: 'Searches', cell: (row) => row.search_calls },
                      { header: 'Page credits', cell: (row) => row.firecrawl_credits },
                    ]}
                  />
                  <Pagination meta={meta} onOffset={setUserOffset} />
                </>
              )
            }
          </QueryBoundary>
        </section>
      </div>
    </>
  )
}
