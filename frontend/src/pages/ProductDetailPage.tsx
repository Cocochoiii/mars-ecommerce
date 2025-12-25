import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation } from '@apollo/client'
import { ShoppingCartIcon, HeartIcon, TruckIcon, ShieldCheckIcon, ArrowPathIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon, ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/solid'
import toast from 'react-hot-toast'
import { PRODUCT_QUERY, RELATED_PRODUCTS_QUERY, CART_QUERY } from '../services/queries'
import { ADD_TO_CART_MUTATION } from '../services/mutations'
import { ProductCard } from '../components/common/ProductCard'
import { Rating } from '../components/common/Rating'
import { LoadingPage, ProductGridSkeleton } from '../components/common/Loading'
import { useCartStore } from '../store/cartStore'
import { formatCurrency, formatDate, getProductImage, getStockStatus, cn } from '../utils/helpers'
import type { Product, ProductVariant } from '../types'

export function ProductDetailPage() {
  const { slug } = useParams()
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [selectedImage, setSelectedImage] = useState(0)
  const [isWishlisted, setIsWishlisted] = useState(false)

  const { openCart, setCart } = useCartStore()

  const { data, loading, error } = useQuery(PRODUCT_QUERY, {
    variables: { slug },
    skip: !slug,
  })

  const { data: relatedData, loading: relatedLoading } = useQuery(RELATED_PRODUCTS_QUERY, {
    variables: { productId: data?.product?.id, limit: 4 },
    skip: !data?.product?.id,
  })

  const [addToCart, { loading: addingToCart }] = useMutation(ADD_TO_CART_MUTATION, {
    refetchQueries: [{ query: CART_QUERY }],
    onCompleted: (data) => {
      setCart(data.addToCart)
      toast.success('Added to cart!')
      openCart()
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to add to cart')
    },
  })

  if (loading) return <LoadingPage />
  if (error || !data?.product) {
    return (
      <div className="container-custom py-16 text-center">
        <h1 className="text-2xl font-bold text-space-900 mb-4">Product not found</h1>
        <Link to="/products" className="btn-primary">
          Browse Products
        </Link>
      </div>
    )
  }

  const product: Product = data.product
  const relatedProducts: Product[] = relatedData?.relatedProducts || []
  const stockStatus = getStockStatus(product.stockStatus)
  const images = product.images.length > 0 ? product.images : [getProductImage()]
  const currentPrice = selectedVariant?.price || product.price
  const comparePrice = selectedVariant?.compareAtPrice || product.compareAtPrice

  const handleAddToCart = () => {
    if (product.stockStatus === 'out_of_stock') {
      toast.error('Product is out of stock')
      return
    }

    addToCart({
      variables: {
        input: {
          productId: product.id,
          variantId: selectedVariant?.id,
          quantity,
        },
      },
    })
  }

  return (
    <div className="bg-white">
      {/* Breadcrumb */}
      <div className="bg-space-50 py-4">
        <div className="container-custom">
          <nav className="text-sm text-space-500">
            <Link to="/" className="hover:text-mars-500">Home</Link>
            <span className="mx-2">/</span>
            <Link to="/products" className="hover:text-mars-500">Products</Link>
            {product.category && (
              <>
                <span className="mx-2">/</span>
                <Link to={`/category/${product.category.slug}`} className="hover:text-mars-500">
                  {product.category.name}
                </Link>
              </>
            )}
            <span className="mx-2">/</span>
            <span className="text-space-900">{product.name}</span>
          </nav>
        </div>
      </div>

      {/* Product Section */}
      <section className="container-custom py-8">
        <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
          {/* Images */}
          <div>
            {/* Main Image */}
            <div className="relative aspect-square rounded-2xl overflow-hidden bg-space-100 mb-4">
              <img
                src={images[selectedImage]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
              {images.length > 1 && (
                <>
                  <button
                    onClick={() => setSelectedImage((prev) => (prev === 0 ? images.length - 1 : prev - 1))}
                    className="absolute left-4 top-1/2 -translate-y-1/2 p-2 bg-white/80 rounded-full shadow hover:bg-white transition"
                  >
                    <ChevronLeftIcon className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setSelectedImage((prev) => (prev === images.length - 1 ? 0 : prev + 1))}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-2 bg-white/80 rounded-full shadow hover:bg-white transition"
                  >
                    <ChevronRightIcon className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
                {images.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={cn(
                      'flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition',
                      selectedImage === index ? 'border-mars-500' : 'border-transparent'
                    )}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div>
            {/* Category */}
            {product.category && (
              <Link
                to={`/category/${product.category.slug}`}
                className="text-sm text-mars-500 font-medium hover:text-mars-600"
              >
                {product.category.name}
              </Link>
            )}

            {/* Title */}
            <h1 className="text-2xl md:text-3xl font-display font-bold text-space-900 mt-2 mb-4">
              {product.name}
            </h1>

            {/* Rating */}
            <div className="flex items-center gap-4 mb-4">
              <Rating value={product.averageRating} showValue />
              <span className="text-space-500">({product.totalReviews} reviews)</span>
              <span className="text-space-300">|</span>
              <span className="text-space-500">{product.totalSold} sold</span>
            </div>

            {/* Price */}
            <div className="flex items-center gap-4 mb-6">
              <span className="text-3xl font-bold text-space-900">
                {formatCurrency(currentPrice)}
              </span>
              {comparePrice && comparePrice > currentPrice && (
                <>
                  <span className="text-xl text-space-400 line-through">
                    {formatCurrency(comparePrice)}
                  </span>
                  <span className="badge bg-mars-500 text-white">
                    -{Math.round(((comparePrice - currentPrice) / comparePrice) * 100)}%
                  </span>
                </>
              )}
            </div>

            {/* Stock Status */}
            <p className={cn('font-medium mb-6', stockStatus.color)}>
              {stockStatus.label}
              {product.stockStatus === 'low_stock' && ` - Only ${product.quantity} left`}
            </p>

            {/* Variants */}
            {product.variants.length > 0 && (
              <div className="mb-6">
                <h3 className="font-medium text-space-700 mb-3">Select Variant</h3>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => (
                    <button
                      key={variant.id}
                      onClick={() => setSelectedVariant(variant)}
                      disabled={variant.quantity === 0}
                      className={cn(
                        'px-4 py-2 border rounded-lg transition',
                        selectedVariant?.id === variant.id
                          ? 'border-mars-500 bg-mars-50 text-mars-600'
                          : 'border-space-200 hover:border-space-300',
                        variant.quantity === 0 && 'opacity-50 cursor-not-allowed line-through'
                      )}
                    >
                      {variant.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="mb-6">
              <h3 className="font-medium text-space-700 mb-3">Quantity</h3>
              <div className="flex items-center border border-space-200 rounded-lg w-fit">
                <button
                  onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                  className="p-3 hover:bg-space-50 transition"
                >
                  -
                </button>
                <span className="px-6 py-3 font-medium">{quantity}</span>
                <button
                  onClick={() => setQuantity((prev) => prev + 1)}
                  className="p-3 hover:bg-space-50 transition"
                >
                  +
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-4 mb-8">
              <button
                onClick={handleAddToCart}
                disabled={addingToCart || product.stockStatus === 'out_of_stock'}
                className="btn-primary btn-lg flex-1 justify-center"
              >
                <ShoppingCartIcon className="w-5 h-5 mr-2" />
                {addingToCart ? 'Adding...' : 'Add to Cart'}
              </button>
              <button
                onClick={() => setIsWishlisted(!isWishlisted)}
                className="btn-outline btn-lg"
              >
                {isWishlisted ? (
                  <HeartSolidIcon className="w-6 h-6 text-red-500" />
                ) : (
                  <HeartIcon className="w-6 h-6" />
                )}
              </button>
            </div>

            {/* Features */}
            <div className="grid grid-cols-3 gap-4 p-4 bg-space-50 rounded-xl">
              <div className="text-center">
                <TruckIcon className="w-6 h-6 mx-auto mb-2 text-mars-500" />
                <p className="text-sm font-medium text-space-700">Free Shipping</p>
              </div>
              <div className="text-center">
                <ShieldCheckIcon className="w-6 h-6 mx-auto mb-2 text-mars-500" />
                <p className="text-sm font-medium text-space-700">Secure Payment</p>
              </div>
              <div className="text-center">
                <ArrowPathIcon className="w-6 h-6 mx-auto mb-2 text-mars-500" />
                <p className="text-sm font-medium text-space-700">Easy Returns</p>
              </div>
            </div>

            {/* SKU */}
            <p className="text-sm text-space-500 mt-6">
              SKU: {selectedVariant?.sku || product.sku}
            </p>
          </div>
        </div>
      </section>

      {/* Description & Reviews */}
      <section className="bg-space-50 py-12">
        <div className="container-custom">
          <div className="grid md:grid-cols-3 gap-8">
            {/* Description */}
            <div className="md:col-span-2">
              <h2 className="text-xl font-display font-bold text-space-900 mb-4">Description</h2>
              <div className="prose prose-space max-w-none">
                <p className="text-space-600 whitespace-pre-line">{product.description}</p>
              </div>

              {/* Tags */}
              {product.tags.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-medium text-space-700 mb-2">Tags</h3>
                  <div className="flex flex-wrap gap-2">
                    {product.tags.map((tag) => (
                      <Link
                        key={tag}
                        to={`/products?search=${tag}`}
                        className="px-3 py-1 bg-white border border-space-200 rounded-full text-sm text-space-600 hover:border-mars-500 hover:text-mars-500 transition"
                      >
                        {tag}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Reviews Summary */}
            <div>
              <h2 className="text-xl font-display font-bold text-space-900 mb-4">Reviews</h2>
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <div className="text-center mb-6">
                  <p className="text-4xl font-bold text-space-900">{product.averageRating.toFixed(1)}</p>
                  <Rating value={product.averageRating} size="lg" />
                  <p className="text-space-500 mt-2">Based on {product.totalReviews} reviews</p>
                </div>

                {product.reviews.slice(0, 3).map((review) => (
                  <div key={review.id} className="border-t border-space-100 pt-4 mt-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Rating value={review.rating} size="sm" />
                      {review.isVerifiedPurchase && (
                        <span className="badge-success">Verified</span>
                      )}
                    </div>
                    <p className="text-sm text-space-600 line-clamp-3">{review.comment}</p>
                    <p className="text-xs text-space-400 mt-2">
                      {review.user.firstName} - {formatDate(review.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="py-12">
          <div className="container-custom">
            <h2 className="text-2xl font-display font-bold text-space-900 mb-6">
              Related Products
            </h2>
            {relatedLoading ? (
              <ProductGridSkeleton count={4} />
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                {relatedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
