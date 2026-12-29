import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { QueryBoundary } from '@/components/QueryBoundary'
import { CompetitorForm } from '@/features/competitors/CompetitorForm'
import { DiscoveryBadge } from '@/features/competitors/DiscoveryBadge'
import { useCompetitors } from '@/features/competitors/hooks'
import { useAllProducts } from '@/features/products/hooks'
import { UsageMeter } from '@/features/profile/UsageMeter'

export function CompetitorsPage() {
  const navigate = useNavigate()
  const [offset, setOffset] = useState(0)
  const [adding, setAdding] = useState(false)
  const query = useCompetitors(offset)
  const products = useAllProducts()
  const noProducts = products.data?.items.length === 0

  return (
    <>
      <PageHeader
        title="Competitors"
        intro="The companies you track. We find their pages and research them for you."
        actions={
          !adding && !noProducts ? (
            <Button onClick={() => setAdding(true)}>Add competitor</Button>
          ) : null
        }
      />
      <div className="grid gap-4">
        <UsageMeter only={['competitors']} />
        {noProducts ? (
          <EmptyState
            title="Add a product first"
            action={
              <Link to="/products" className="underline">
                Go to products
              </Link>
            }
          >
            A competitor is tracked against one of your products.
          </EmptyState>
        ) : null}
        {adding && products.data ? (
          <Card aria-label="Add a competitor">
            <CompetitorForm
              products={products.data.items}
              onDone={(id) => (id ? void navigate(`/competitors/${id}`) : setAdding(false))}
            />
          </Card>
        ) : null}
        <QueryBoundary query={query} label="Loading competitors…">
          {({ items, meta }) =>
            items.length === 0 ? (
              noProducts ? null : (
                <EmptyState
                  title="No competitors yet"
                  action={
                    <Button onClick={() => setAdding(true)}>Add your first competitor</Button>
                  }
                >
                  Add a competitor and we will find the pages worth watching.
                </EmptyState>
              )
            ) : (
              <>
                <ul className="grid gap-3">
                  {items.map((competitor) => (
                    <li key={competitor.id}>
                      <Card className="flex flex-wrap items-center justify-between gap-3">
                        <div className="grid gap-1">
                          <h2 className="text-lg font-medium">
                            <Link to={`/competitors/${competitor.id}`} className="underline">
                              {competitor.name}
                            </Link>
                          </h2>
                          <p className="text-sm text-neutral-600">For {competitor.product_name}</p>
                        </div>
                        <DiscoveryBadge status={competitor.discovery_status} />
                      </Card>
                    </li>
                  ))}
                </ul>
                <Pagination meta={meta} onOffset={setOffset} />
              </>
            )
          }
        </QueryBoundary>
      </div>
    </>
  )
}
