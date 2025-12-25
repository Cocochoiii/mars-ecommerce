import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { Dialog, Transition } from '@headlessui/react'
import { XMarkIcon, MinusIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { ShoppingBagIcon } from '@heroicons/react/24/solid'
import { useMutation } from '@apollo/client'
import toast from 'react-hot-toast'
import { useCartStore } from '../../store/cartStore'
import { UPDATE_CART_ITEM_MUTATION, REMOVE_FROM_CART_MUTATION } from '../../services/mutations'
import { CART_QUERY } from '../../services/queries'
import { formatCurrency, getProductImage } from '../../utils/helpers'
import { Loading } from '../common/Loading'

export function CartDrawer() {
  const { cart, isOpen, closeCart, setCart, isLoading } = useCartStore()

  const [updateCartItem] = useMutation(UPDATE_CART_ITEM_MUTATION, {
    refetchQueries: [{ query: CART_QUERY }],
    onCompleted: (data) => setCart(data.updateCartItem),
    onError: (error) => toast.error(error.message),
  })

  const [removeFromCart] = useMutation(REMOVE_FROM_CART_MUTATION, {
    refetchQueries: [{ query: CART_QUERY }],
    onCompleted: (data) => {
      setCart(data.removeFromCart)
      toast.success('Item removed from cart')
    },
    onError: (error) => toast.error(error.message),
  })

  const handleUpdateQuantity = (productId: string, quantity: number, variantId?: string) => {
    if (quantity < 1) return
    updateCartItem({
      variables: {
        input: { productId, quantity, variantId },
      },
    })
  }

  const handleRemove = (productId: string, variantId?: string) => {
    removeFromCart({
      variables: { productId, variantId },
    })
  }

  return (
    <Transition.Root show={isOpen} as={Fragment}>
      <Dialog as="div" className="relative z-50" onClose={closeCart}>
        <Transition.Child
          as={Fragment}
          enter="ease-in-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in-out duration-300"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-space-900/50 backdrop-blur-sm transition-opacity" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
              <Transition.Child
                as={Fragment}
                enter="transform transition ease-in-out duration-300"
                enterFrom="translate-x-full"
                enterTo="translate-x-0"
                leave="transform transition ease-in-out duration-300"
                leaveFrom="translate-x-0"
                leaveTo="translate-x-full"
              >
                <Dialog.Panel className="pointer-events-auto w-screen max-w-md">
                  <div className="flex h-full flex-col bg-white shadow-xl">
                    {/* Header */}
                    <div className="flex items-center justify-between px-4 py-4 border-b border-space-100">
                      <Dialog.Title className="text-lg font-display font-semibold text-space-900 flex items-center gap-2">
                        <ShoppingBagIcon className="w-6 h-6 text-mars-500" />
                        Shopping Cart
                        {cart && cart.itemCount > 0 && (
                          <span className="ml-2 px-2 py-0.5 bg-mars-100 text-mars-600 text-sm rounded-full">
                            {cart.itemCount}
                          </span>
                        )}
                      </Dialog.Title>
                      <button
                        onClick={closeCart}
                        className="p-2 hover:bg-space-100 rounded-full transition"
                      >
                        <XMarkIcon className="w-6 h-6 text-space-500" />
                      </button>
                    </div>

                    {/* Cart items */}
                    <div className="flex-1 overflow-y-auto py-4">
                      {isLoading ? (
                        <div className="flex items-center justify-center h-full">
                          <Loading />
                        </div>
                      ) : !cart || cart.items.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-center px-4">
                          <ShoppingBagIcon className="w-16 h-16 text-space-300 mb-4" />
                          <h3 className="text-lg font-medium text-space-900 mb-2">
                            Your cart is empty
                          </h3>
                          <p className="text-space-500 mb-6">
                            Looks like you haven't added any items yet.
                          </p>
                          <Link
                            to="/products"
                            onClick={closeCart}
                            className="btn-primary"
                          >
                            Start Shopping
                          </Link>
                        </div>
                      ) : (
                        <ul className="divide-y divide-space-100">
                          {cart.items.map((item) => (
                            <li key={item.id} className="px-4 py-4">
                              <div className="flex gap-4">
                                {/* Image */}
                                <Link
                                  to={`/products/${item.product.slug}`}
                                  onClick={closeCart}
                                  className="flex-shrink-0"
                                >
                                  <img
                                    src={getProductImage(item.product.images, item.product.thumbnail || undefined)}
                                    alt={item.product.name}
                                    className="w-20 h-20 object-cover rounded-lg"
                                  />
                                </Link>

                                {/* Details */}
                                <div className="flex-1 min-w-0">
                                  <Link
                                    to={`/products/${item.product.slug}`}
                                    onClick={closeCart}
                                    className="font-medium text-space-900 hover:text-mars-500 transition line-clamp-2"
                                  >
                                    {item.product.name}
                                  </Link>
                                  {item.variant && (
                                    <p className="text-sm text-space-500 mt-1">
                                      {item.variant.name}
                                    </p>
                                  )}
                                  <p className="text-mars-600 font-medium mt-1">
                                    {formatCurrency(item.price)}
                                  </p>

                                  {/* Quantity controls */}
                                  <div className="flex items-center justify-between mt-3">
                                    <div className="flex items-center border border-space-200 rounded-lg">
                                      <button
                                        onClick={() =>
                                          handleUpdateQuantity(
                                            item.product.id,
                                            item.quantity - 1,
                                            item.variant?.id
                                          )
                                        }
                                        disabled={item.quantity <= 1}
                                        className="p-2 hover:bg-space-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
                                      >
                                        <MinusIcon className="w-4 h-4" />
                                      </button>
                                      <span className="px-4 py-2 font-medium text-space-900">
                                        {item.quantity}
                                      </span>
                                      <button
                                        onClick={() =>
                                          handleUpdateQuantity(
                                            item.product.id,
                                            item.quantity + 1,
                                            item.variant?.id
                                          )
                                        }
                                        className="p-2 hover:bg-space-50 transition"
                                      >
                                        <PlusIcon className="w-4 h-4" />
                                      </button>
                                    </div>

                                    <button
                                      onClick={() =>
                                        handleRemove(item.product.id, item.variant?.id)
                                      }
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
                      )}
                    </div>

                    {/* Footer */}
                    {cart && cart.items.length > 0 && (
                      <div className="border-t border-space-100 px-4 py-4 space-y-4">
                        {/* Summary */}
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-space-500">Subtotal</span>
                            <span className="text-space-900">{formatCurrency(cart.subtotal)}</span>
                          </div>
                          {cart.discount > 0 && (
                            <div className="flex justify-between text-sm">
                              <span className="text-green-600">Discount</span>
                              <span className="text-green-600">
                                -{formatCurrency(cart.discount)}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between text-lg font-semibold pt-2 border-t border-space-100">
                            <span>Total</span>
                            <span className="text-mars-600">{formatCurrency(cart.total)}</span>
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="space-y-2">
                          <Link
                            to="/checkout"
                            onClick={closeCart}
                            className="btn-primary w-full justify-center py-3"
                          >
                            Checkout
                          </Link>
                          <Link
                            to="/cart"
                            onClick={closeCart}
                            className="btn-secondary w-full justify-center"
                          >
                            View Cart
                          </Link>
                        </div>

                        <p className="text-xs text-center text-space-500">
                          Shipping and taxes calculated at checkout
                        </p>
                      </div>
                    )}
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  )
}
