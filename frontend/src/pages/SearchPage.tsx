import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@apollo/client'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { SEARCH_PRODUCTS_QUERY } from '../services/queries'
import { ProductCard } from '../components/common/ProductCard'
import { ProductGridSkeleton } from '../components/common/Loading'
import type { Product } from '../types'

export function SearchPage() {
  const [searchParams] = useSearchParams()
  const query = searchParams.get('q') || ''

  const { data, loading } = useQuery(SEARCH_PRODUCTS_QUERY, {
    variables: {
      query,
      pagination: { limit: 20 },
    },
    skip: !query,
  })

  const products: Product[] = data?.searchProducts?.edges || []
  const totalCount = data?.searchProducts?.pageInfo?.totalCount || 0

  return (
    <div className="bg-space-50 min-h-screen py-8">
      <div className="container-custom">
        {/* Search Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <MagnifyingGlassIcon className="w-8 h-8 text-mars-500" />
            <h1 className="text-3xl font-display font-bold text-space-900">
              Search Results
            </h1>
          </div>
          {query && (
            <p className="text-space-500">
              {loading ? (
                'Searching...'
              ) : (
                <>
                  {totalCount} result{totalCount !== 1 ? 's' : ''} for "{query}"
                </>
              )}
            </p>
          )}
        </div>

        {/* Results */}
        {!query ? (
          <div className="text-center py-16 bg-white rounded-xl shadow-sm">
            <MagnifyingGlassIcon className="w-16 h-16 text-space-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-space-900 mb-2">Start Searching</h2>
            <p className="text-space-500">
              Enter a search term to find products
            </p>
          </div>
        ) : loading ? (
          <ProductGridSkeleton count={8} />
        ) : products.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-xl shadow-sm">
            <MagnifyingGlassIcon className="w-16 h-16 text-space-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-space-900 mb-2">No Results Found</h2>
            <p className="text-space-500 mb-6">
              We couldn't find any products matching "{query}"
            </p>
            <div className="max-w-md mx-auto">
              <p className="text-sm text-space-500 mb-4">Try:</p>
              <ul className="text-sm text-space-600 space-y-2">
                <li>• Check your spelling</li>
                <li>• Use more general terms</li>
                <li>• Try different keywords</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
