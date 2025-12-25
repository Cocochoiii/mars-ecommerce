import { Link } from 'react-router-dom'
import { useMutation } from '@apollo/client'
import { TrashIcon, MinusIcon, PlusIcon, ShoppingBagIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { useCartStore } from '../store/cartStore'
import { UPDATE_CART_ITEM_MUTATION, REMOVE_FROM_CART_MUTATION, CLEAR_CART_MUTATION } from '../services/mutations'
import { CART_QUERY } from '../services/queries'
import { Loading, LoadingPage } from '../components/common/Loading'
import { formatCurrency, getProductImage } from '../utils/helpers'

export function CartPage() {
  const { cart, setCart, isLoading } = useCartStore()

  const [updateCartItem, { loading: updating }] = useMutation(UPDATE_CART_ITEM_MUTATION, {
    refetchQueries: [{ query: CART_QUERY }],
    onCompleted: (data) => setCart(data.updateCartItem),
    onError: (error) => toast.error(error.message),
  })

  const [removeFromCart] = useMutation(REMOVE_FROM_CART_MUTATION, {
    refetchQueries: [{ query: CART_QUERY }],
    onCompleted: (data) => {
      setCart(data.removeFromCart)
      toast.success('Item removed')
    },
    onError: (error) => toast.error(error.message),
  })

  const [clearCart, { loading: clearing }] = useMutation(CLEAR_CART_MUTATION, {
    refetchQueries: [{ query: CART_QUERY }],
    onCompleted: (data) => {
      setCart(data.clearCart)
      toast.success('Cart cleared')
    },
    onError: (error) => toast.error(error.message),
  })

  const handleUpdateQuantity = (productId: string, quantity: number, variantId?: string) => {
    if (quantity < 1) return
    updateCartItem({
      variables: { input: { productId, quantity, variantId } },
    })
  }

  if (isLoading) return <LoadingPage />

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container-custom py-16 text-center">
        <ShoppingBagIcon className="w-24 h-24 text-space-300 mx-auto mb-6" />
        <h1 className="text-2xl font-display font-bold text-space-900 mb-4">Your Cart is Empty</h1>
        <p className="text-space-500 mb-8">Looks like you haven't added any items to your cart yet.</p>
        <Link to="/products" className="btn-primary btn-lg">
          Start Shopping
        </Link>
      </div>
    )
  }

  return (
    <div className="bg-space-50 min-h-screen py-8">
      <div className="container-custom">
        <h1 className="text-3xl font-display font-bold text-space-900 mb-8">Shopping Cart</h1>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-space-100">
                <span className="font-medium text-space-700">{cart.itemCount} Items</span>
                <button
                  onClick={() => clearCart()}
                  disabled={clearing}
                  className="text-sm text-red-500 hover:text-red-600"
                >
                  {clearing ? 'Clearing...' : 'Clear Cart'}
                </button>
              </div>

              {/* Items */}
              <ul className="divide-y divide-space-100">
                {cart.items.map((item) => (
                  <li key={item.id} className="p-6">
                    <div className="flex gap-4">
                      <Link to={`/products/${item.product.slug}`} className="flex-shrink-0">
                        <img
                          src={getProductImage(item.product.images, item.product.thumbnail || undefined)}
                          alt={item.product.name}
                          className="w-24 h-24 object-cover rounded-lg"
                        />
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between">
                          <div>
                            <Link
                              to={`/products/${item.product.slug}`}
                              className="font-medium text-space-900 hover:text-mars-500"
                            >
                              {item.product.name}
                            </Link>
                            {item.variant && (
                              <p className="text-sm text-space-500 mt-1">{item.variant.name}</p>
                            )}
                          </div>
                          <p className="font-semibold text-space-900">
                            {formatCurrency(item.total)}
                          </p>
                        </div>

                        <div className="flex items-center justify-between mt-4">
                          <div className="flex items-center border border-space-200 rounded-lg">
                            <button
                              onClick={() =>
                                handleUpdateQuantity(item.product.id, item.quantity - 1, item.variant?.id)
                              }
                              disabled={item.quantity <= 1 || updating}
                              className="p-2 hover:bg-space-50 disabled:opacity-50 transition"
                            >
                              <MinusIcon className="w-4 h-4" />
                            </button>
                            <span className="px-4 py-2 font-medium min-w-[3rem] text-center">
                              {updating ? <Loading size="sm" /> : item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                handleUpdateQuantity(item.product.id, item.quantity + 1, item.variant?.id)
                              }
                              disabled={updating}
                              className="p-2 hover:bg-space-50 disabled:opacity-50 transition"
                            >
                              <PlusIcon className="w-4 h-4" />
                            </button>
                          </div>

                          <button
                            onClick={() => removeFromCart({ variables: { productId: item.product.id, variantId: item.variant?.id } })}
                            className="p-2 text-space-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition"
                          >
                            <TrashIcon className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Order Summary */}
          <div>
            <div className="bg-white rounded-xl shadow-sm p-6 sticky top-24">
              <h2 className="text-lg font-semibold text-space-900 mb-6">Order Summary</h2>

              <div className="space-y-4 mb-6">
                <div className="flex justify-between text-space-600">
                  <span>Subtotal</span>
                  <span>{formatCurrency(cart.subtotal)}</span>
                </div>
                {cart.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(cart.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-space-600">
                  <span>Shipping</span>
                  <span className="text-green-600">Free</span>
                </div>
                <div className="border-t border-space-100 pt-4 flex justify-between text-lg font-semibold">
                  <span>Total</span>
                  <span className="text-mars-600">{formatCurrency(cart.total)}</span>
                </div>
              </div>

              <Link to="/checkout" className="btn-primary w-full justify-center py-3 mb-4">
                Proceed to Checkout
              </Link>

              <Link to="/products" className="btn-secondary w-full justify-center">
                Continue Shopping
              </Link>

              <p className="text-xs text-center text-space-500 mt-4">
                Taxes and shipping calculated at checkout
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
