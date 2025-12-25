import { useState, useEffect } from 'react'
import { useQuery } from '@apollo/client'
import { useSearchParams } from 'react-router-dom'
import { FunnelIcon, Squares2X2Icon, ListBulletIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { PRODUCTS_QUERY, CATEGORIES_QUERY } from '../services/queries'
import { ProductCard } from '../components/common/ProductCard'
import { ProductGridSkeleton, Loading } from '../components/common/Loading'
import type { Product, Category, ProductFilter, PaginationInput } from '../types'

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [showFilters, setShowFilters] = useState(false)
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  // Parse URL params into filter
  const filter: ProductFilter = {
    category: searchParams.get('category') || undefined,
    minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
    maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
    inStock: searchParams.get('inStock') === 'true',
    isFeatured: searchParams.get('featured') === 'true' || undefined,
    search: searchParams.get('q') || undefined,
  }

  const pagination: PaginationInput = {
    page: Number(searchParams.get('page')) || 1,
    limit: 12,
    sortBy: searchParams.get('sortBy') || 'createdAt',
    sortOrder: (searchParams.get('sortOrder') as 'asc' | 'desc') || 'desc',
  }

  const { data, loading, fetchMore } = useQuery(PRODUCTS_QUERY, {
    variables: { filter, pagination },
  })

  const { data: categoriesData } = useQuery(CATEGORIES_QUERY, {
    variables: { pagination: { limit: 20 } },
  })

  const products: Product[] = data?.products?.edges || []
  const pageInfo = data?.products?.pageInfo
  const categories: Category[] = categoriesData?.categories?.edges || []

  const updateFilter = (key: string, value: string | null) => {
    const newParams = new URLSearchParams(searchParams)
    if (value) {
      newParams.set(key, value)
    } else {
      newParams.delete(key)
    }
    newParams.delete('page') // Reset page when filter changes
    setSearchParams(newParams)
  }

  const clearFilters = () => {
    setSearchParams({})
  }

  const loadMore = () => {
    if (pageInfo?.hasNextPage) {
      fetchMore({
        variables: {
          pagination: { ...pagination, page: pageInfo.currentPage + 1 },
        },
      })
    }
  }

  const activeFiltersCount = Object.values(filter).filter(Boolean).length

  return (
    <div className="bg-space-50 min-h-screen">
      <div className="container-custom py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold text-space-900">
              {filter.search ? `Search: "${filter.search}"` : 'All Products'}
            </h1>
            {pageInfo && (
              <p className="text-space-500 mt-1">
                Showing {products.length} of {pageInfo.totalCount} products
              </p>
            )}
          </div>

          <div className="flex items-center gap-4">
            {/* Sort */}
            <select
              value={`${pagination.sortBy}-${pagination.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split('-')
                const newParams = new URLSearchParams(searchParams)
                newParams.set('sortBy', sortBy)
                newParams.set('sortOrder', sortOrder)
                setSearchParams(newParams)
              }}
              className="input py-2 w-auto"
            >
              <option value="createdAt-desc">Newest</option>
              <option value="createdAt-asc">Oldest</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="averageRating-desc">Top Rated</option>
              <option value="totalSold-desc">Best Selling</option>
            </select>

            {/* View Mode */}
            <div className="hidden md:flex items-center border border-space-200 rounded-lg">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-mars-100 text-mars-600' : 'text-space-500'}`}
              >
                <Squares2X2Icon className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' ? 'bg-mars-100 text-mars-600' : 'text-space-500'}`}
              >
                <ListBulletIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Filter Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="btn-secondary md:hidden relative"
            >
              <FunnelIcon className="w-5 h-5" />
              {activeFiltersCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-mars-500 text-white text-xs rounded-full flex items-center justify-center">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex gap-8">
          {/* Sidebar Filters */}
          <aside className={`${showFilters ? 'block' : 'hidden'} md:block w-full md:w-64 flex-shrink-0`}>
            <div className="bg-white rounded-xl p-6 shadow-sm sticky top-24">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-semibold text-space-900">Filters</h2>
                {activeFiltersCount > 0 && (
                  <button
                    onClick={clearFilters}
                    className="text-sm text-mars-500 hover:text-mars-600"
                  >
                    Clear all
                  </button>
                )}
              </div>

              {/* Categories */}
              <div className="mb-6">
                <h3 className="font-medium text-space-700 mb-3">Category</h3>
                <div className="space-y-2">
                  {categories.map((category) => (
                    <label key={category.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="category"
                        checked={filter.category === category.id}
                        onChange={() => updateFilter('category', category.id)}
                        className="text-mars-500 focus:ring-mars-500"
                      />
                      <span className="text-space-600">{category.name}</span>
                      <span className="text-space-400 text-sm">({category.productCount})</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Price Range */}
              <div className="mb-6">
                <h3 className="font-medium text-space-700 mb-3">Price Range</h3>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder="Min"
                    value={filter.minPrice || ''}
                    onChange={(e) => updateFilter('minPrice', e.target.value || null)}
                    className="input py-2"
                  />
                  <span className="text-space-400">-</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={filter.maxPrice || ''}
                    onChange={(e) => updateFilter('maxPrice', e.target.value || null)}
                    className="input py-2"
                  />
                </div>
              </div>

              {/* Stock Status */}
              <div className="mb-6">
                <h3 className="font-medium text-space-700 mb-3">Availability</h3>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filter.inStock || false}
                    onChange={(e) => updateFilter('inStock', e.target.checked ? 'true' : null)}
                    className="text-mars-500 focus:ring-mars-500 rounded"
                  />
                  <span className="text-space-600">In Stock Only</span>
                </label>
              </div>

              {/* Featured */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={filter.isFeatured || false}
                    onChange={(e) => updateFilter('featured', e.target.checked ? 'true' : null)}
                    className="text-mars-500 focus:ring-mars-500 rounded"
                  />
                  <span className="text-space-600">Featured Only</span>
                </label>
              </div>
            </div>
          </aside>

          {/* Product Grid */}
          <main className="flex-1">
            {/* Active Filters */}
            {activeFiltersCount > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {filter.category && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-mars-100 text-mars-700 rounded-full text-sm">
                    Category: {categories.find((c) => c.id === filter.category)?.name}
                    <button onClick={() => updateFilter('category', null)}>
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  </span>
                )}
                {filter.minPrice && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-mars-100 text-mars-700 rounded-full text-sm">
                    Min: ${filter.minPrice}
                    <button onClick={() => updateFilter('minPrice', null)}>
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  </span>
                )}
                {filter.maxPrice && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-mars-100 text-mars-700 rounded-full text-sm">
                    Max: ${filter.maxPrice}
                    <button onClick={() => updateFilter('maxPrice', null)}>
                      <XMarkIcon className="w-4 h-4" />
                    </button>
                  </span>
                )}
              </div>
            )}

            {loading && products.length === 0 ? (
              <ProductGridSkeleton count={12} />
            ) : products.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-space-500 text-lg">No products found</p>
                <button onClick={clearFilters} className="btn-primary mt-4">
                  Clear Filters
                </button>
              </div>
            ) : (
              <>
                <div className={`grid gap-4 md:gap-6 ${viewMode === 'grid' ? 'grid-cols-2 md:grid-cols-3' : 'grid-cols-1'}`}>
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                {/* Load More */}
                {pageInfo?.hasNextPage && (
                  <div className="text-center mt-8">
                    <button
                      onClick={loadMore}
                      disabled={loading}
                      className="btn-outline"
                    >
                      {loading ? <Loading size="sm" /> : 'Load More'}
                    </button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  )
}
