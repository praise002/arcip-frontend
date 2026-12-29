import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmButton } from '@/components/ConfirmButton'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/ErrorState'
import { ExternalLink } from '@/components/ExternalLink'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { QueryBoundary } from '@/components/QueryBoundary'
import { useDeleteProduct, useProducts } from '@/features/products/hooks'
import { ProductForm } from '@/features/products/ProductForm'
import { UsageMeter } from '@/features/profile/UsageMeter'
import type { Product } from '@/lib/api/types'

function ProductCard({ product }: { product: Product }) {
  const [editing, setEditing] = useState(false)
  const remove = useDeleteProduct()
  if (editing) {
    return (
      <Card aria-label={`Edit ${product.name}`}>
        <ProductForm product={product} onDone={() => setEditing(false)} />
      </Card>
    )
  }
  return (
    <Card aria-label={product.name} className="grid gap-2">
      <h2 className="text-lg font-medium">{product.name}</h2>
      {product.website ? <ExternalLink href={product.website} /> : null}
      {product.description ? <p className="text-neutral-700">{product.description}</p> : null}
      {remove.isError ? <ErrorState error={remove.error} /> : null}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setEditing(true)}>
          Edit
        </Button>
        <ConfirmButton
          label="Delete"
          question={`Delete ${product.name}?`}
          confirmLabel="Yes, delete"
          disabled={remove.isPending}
          onConfirm={() => remove.mutate(product.id)}
        />
      </div>
    </Card>
  )
}

export function ProductsPage() {
  const [offset, setOffset] = useState(0)
  const [adding, setAdding] = useState(false)
  const query = useProducts(offset)
  return (
    <>
      <PageHeader
        title="Products"
        intro="The products you sell. Competitors are tracked against one of them."
        actions={!adding ? <Button onClick={() => setAdding(true)}>Add product</Button> : null}
      />
      <div className="grid gap-4">
        <UsageMeter only={['products']} />
        {adding ? (
          <Card aria-label="Add a product">
            <ProductForm onDone={() => setAdding(false)} />
          </Card>
        ) : null}
        <QueryBoundary query={query} label="Loading products…">
          {({ items, meta }) =>
            items.length === 0 && !adding ? (
              <EmptyState
                title="No products yet"
                action={<Button onClick={() => setAdding(true)}>Add your first product</Button>}
              >
                Add the product you want to keep an eye on competitors for. You can then add
                competitors to it.
              </EmptyState>
            ) : (
              <>
                <ul className="grid gap-3">
                  {items.map((product) => (
                    <li key={product.id}>
                      <ProductCard product={product} />
                    </li>
                  ))}
                </ul>
                <Pagination meta={meta} onOffset={setOffset} />
                {items.length > 0 ? (
                  <p className="text-sm text-neutral-600">
                    Next,{' '}
                    <Link to="/competitors" className="underline">
                      add competitors
                    </Link>
                    .
                  </p>
                ) : null}
              </>
            )
          }
        </QueryBoundary>
      </div>
    </>
  )
}
