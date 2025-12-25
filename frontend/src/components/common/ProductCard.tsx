import { Link } from 'react-router-dom'
import { HeartIcon, ShoppingCartIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid'
import { useMutation } from '@apollo/client'
import toast from 'react-hot-toast'
import { ADD_TO_CART_MUTATION } from '../../services/mutations'
import { CART_QUERY } from '../../services/queries'
import { useCartStore } from '../../store/cartStore'
import { Rating } from './Rating'
import { formatCurrency, getProductImage, calculateDiscount, getStockStatus, cn } from '../../utils/helpers'
import type { Product } from '../../types'

interface ProductCardProps {
  product: Product
  isWishlisted?: boolean
  onWishlistToggle?: (productId: string) => void
}

export function ProductCard({ product, isWishlisted = false, onWishlistToggle }: ProductCardProps) {
  const { openCart, setCart } = useCartStore()

  const [addToCart, { loading }] = useMutation(ADD_TO_CART_MUTATION, {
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

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    if (product.stockStatus === 'out_of_stock') {
      toast.error('Product is out of stock')
      return
    }

    addToCart({
      variables: {
        input: {
          productId: product.id,
          quantity: 1,
        },
      },
    })
  }

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    onWishlistToggle?.(product.id)
  }

  const discount = calculateDiscount(product.price, product.compareAtPrice || undefined)
  const stockStatus = getStockStatus(product.stockStatus)
  const image = getProductImage(product.images, product.thumbnail || undefined)

  return (
    <Link to={`/products/${product.slug}`} className="card group">
      {/* Image container */}
      <div className="relative aspect-square overflow-hidden bg-space-50">
        <img
          src={image}
          alt={product.name}
          className="w-full h-full object-cover product-image-zoom"
        />
        
        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {discount && (
            <span className="badge bg-mars-500 text-white">-{discount}%</span>
          )}
          {product.isFeatured && (
            <span className="badge bg-space-900 text-white">Featured</span>
          )}
          {product.stockStatus === 'low_stock' && (
            <span className="badge-warning">Low Stock</span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          onClick={handleWishlistToggle}
          className="absolute top-3 right-3 p-2 bg-white rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-110"
        >
          {isWishlisted ? (
            <HeartSolidIcon className="w-5 h-5 text-red-500" />
          ) : (
            <HeartIcon className="w-5 h-5 text-space-600" />
          )}
        </button>

        {/* Quick add button */}
        <button
          onClick={handleAddToCart}
          disabled={loading || product.stockStatus === 'out_of_stock'}
          className={cn(
            'absolute bottom-3 left-3 right-3 btn py-2.5 opacity-0 group-hover:opacity-100 transition-all duration-200',
            product.stockStatus === 'out_of_stock'
              ? 'bg-space-300 text-space-500 cursor-not-allowed'
              : 'btn-primary'
          )}
        >
          <ShoppingCartIcon className="w-5 h-5 mr-2" />
          {loading ? 'Adding...' : product.stockStatus === 'out_of_stock' ? 'Out of Stock' : 'Add to Cart'}
        </button>
      </div>

      {/* Product info */}
      <div className="p-4">
        {/* Category */}
        {product.category && (
          <p className="text-xs text-space-400 uppercase tracking-wide mb-1">
            {product.category.name}
          </p>
        )}

        {/* Name */}
        <h3 className="font-medium text-space-900 group-hover:text-mars-500 transition line-clamp-2 mb-2">
          {product.name}
        </h3>

        {/* Rating */}
        <div className="flex items-center gap-2 mb-2">
          <Rating value={product.averageRating} size="sm" />
          <span className="text-sm text-space-500">
            ({product.totalReviews})
          </span>
        </div>

        {/* Price */}
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-space-900">
            {formatCurrency(product.price)}
          </span>
          {product.compareAtPrice && product.compareAtPrice > product.price && (
            <span className="text-sm text-space-400 line-through">
              {formatCurrency(product.compareAtPrice)}
            </span>
          )}
        </div>

        {/* Stock status */}
        <p className={cn('text-sm mt-1', stockStatus.color)}>
          {stockStatus.label}
        </p>
      </div>
    </Link>
  )
}
