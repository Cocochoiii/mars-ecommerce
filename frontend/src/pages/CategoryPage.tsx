import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@apollo/client'
import { ChevronRightIcon } from '@heroicons/react/24/outline'
import { CATEGORY_QUERY, PRODUCTS_QUERY } from '../services/queries'
import { ProductCard } from '../components/common/ProductCard'
import { LoadingPage, ProductGridSkeleton } from '../components/common/Loading'
import type { Category, Product } from '../types'

export function CategoryPage() {
  const { slug } = useParams()

  const { data: categoryData, loading: categoryLoading } = useQuery(CATEGORY_QUERY, {
    variables: { slug },
    skip: !slug,
  })

  const category: Category | null = categoryData?.category

  const { data: productsData, loading: productsLoading } = useQuery(PRODUCTS_QUERY, {
    variables: {
      filter: { category: category?.id },
      pagination: { limit: 12 },
    },
    skip: !category?.id,
  })

  const products: Product[] = productsData?.products?.edges || []

  if (categoryLoading) return <LoadingPage />

  if (!category) {
    return (
      <div className="container-custom py-16 text-center">
        <h1 className="text-2xl font-bold text-space-900 mb-4">Category not found</h1>
        <Link to="/products" className="btn-primary">
          Browse All Products
        </Link>
      </div>
    )
  }

  return (
    <div>
      {/* Hero Banner */}
      <div className="relative bg-gradient-to-r from-space-900 to-space-800 text-white">
        {category.image && (
          <div className="absolute inset-0 opacity-30">
            <img
              src={category.image}
              alt=""
              className="w-full h-full object-cover"
            />
          </div>
        )}
        <div className="relative container-custom py-16">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm text-space-300 mb-4">
            <Link to="/" className="hover:text-white">Home</Link>
            <ChevronRightIcon className="w-4 h-4" />
            <Link to="/products" className="hover:text-white">Products</Link>
            {category.parent && (
              <>
                <ChevronRightIcon className="w-4 h-4" />
                <Link to={`/category/${category.parent.slug}`} className="hover:text-white">
                  {category.parent.name}
                </Link>
              </>
            )}
            <ChevronRightIcon className="w-4 h-4" />
            <span className="text-white">{category.name}</span>
          </nav>

          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
            {category.name}
          </h1>
          {category.description && (
            <p className="text-lg text-space-300 max-w-2xl">
              {category.description}
            </p>
          )}
          <p className="mt-4 text-space-400">
            {category.productCount} products
          </p>
        </div>
      </div>

      <div className="container-custom py-8">
        {/* Subcategories */}
        {category.children && category.children.length > 0 && (
          <div className="mb-12">
            <h2 className="text-xl font-semibold text-space-900 mb-6">Subcategories</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {category.children.map((child) => (
                <Link
                  key={child.id}
                  to={`/category/${child.slug}`}
                  className="group p-4 bg-white rounded-xl shadow-sm hover:shadow-md transition text-center"
                >
                  {child.image ? (
                    <img
                      src={child.image}
                      alt={child.name}
                      className="w-16 h-16 object-cover rounded-full mx-auto mb-3 group-hover:scale-110 transition-transform"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-mars-100 rounded-full mx-auto mb-3 flex items-center justify-center">
                      <span className="text-2xl text-mars-500">{child.name.charAt(0)}</span>
                    </div>
                  )}
                  <h3 className="font-medium text-space-900 group-hover:text-mars-500 transition">
                    {child.name}
                  </h3>
                  {child.productCount !== undefined && (
                    <p className="text-sm text-space-500">{child.productCount} items</p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Products */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-space-900">
              All Products in {category.name}
            </h2>
            <select className="input py-2 w-auto">
              <option value="newest">Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>

          {productsLoading ? (
            <ProductGridSkeleton count={8} />
          ) : products.length === 0 ? (
            <div className="text-center py-12 bg-space-50 rounded-xl">
              <p className="text-space-500 text-lg mb-4">No products found in this category</p>
              <Link to="/products" className="btn-primary">
                Browse All Products
              </Link>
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
    </div>
  )
}
