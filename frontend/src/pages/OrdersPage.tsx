import { useState } from 'react'
import { Navigate, Link, useSearchParams } from 'react-router-dom'
import { useQuery } from '@apollo/client'
import { ShoppingBagIcon, TruckIcon, CheckCircleIcon, XCircleIcon, ClockIcon } from '@heroicons/react/24/outline'
import { MY_ORDERS_QUERY } from '../services/queries'
import { useAuthStore } from '../store/authStore'
import { LoadingPage } from '../components/common/Loading'
import { formatCurrency, formatDate, getOrderStatus, cn } from '../utils/helpers'
import type { Order, OrderStatus } from '../types'

export function OrdersPage() {
  const { isAuthenticated } = useAuthStore()
  const [searchParams] = useSearchParams()
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all')
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null)

  const highlightedOrder = searchParams.get('order')

  const { data, loading } = useQuery(MY_ORDERS_QUERY, {
    variables: {
      status: statusFilter === 'all' ? undefined : statusFilter,
      pagination: { limit: 20, sortBy: 'createdAt', sortOrder: 'desc' },
    },
    skip: !isAuthenticated,
  })

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: '/orders' }} replace />
  }

  if (loading) return <LoadingPage />

  const orders: Order[] = data?.myOrders?.edges || []

  const statusFilters = [
    { value: 'all', label: 'All Orders' },
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'shipped', label: 'Shipped' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'cancelled', label: 'Cancelled' },
  ]

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <ClockIcon className="w-5 h-5" />
      case 'processing':
      case 'confirmed':
        return <ShoppingBagIcon className="w-5 h-5" />
      case 'shipped':
        return <TruckIcon className="w-5 h-5" />
      case 'delivered':
        return <CheckCircleIcon className="w-5 h-5" />
      case 'cancelled':
        return <XCircleIcon className="w-5 h-5" />
      default:
        return <ShoppingBagIcon className="w-5 h-5" />
    }
  }

  return (
    <div className="bg-space-50 min-h-screen py-8">
      <div className="container-custom">
        <h1 className="text-3xl font-display font-bold text-space-900 mb-8">My Orders</h1>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          {statusFilters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setStatusFilter(filter.value as OrderStatus | 'all')}
              className={cn(
                'px-4 py-2 rounded-full text-sm font-medium transition',
                statusFilter === filter.value
                  ? 'bg-mars-500 text-white'
                  : 'bg-white text-space-600 hover:bg-space-100'
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <ShoppingBagIcon className="w-16 h-16 text-space-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-space-900 mb-2">No orders yet</h2>
            <p className="text-space-500 mb-6">When you place orders, they will appear here.</p>
            <Link to="/products" className="btn-primary">
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const status = getOrderStatus(order.status)
              const isHighlighted = order.orderNumber === highlightedOrder
              
              return (
                <div
                  key={order.id}
                  className={cn(
                    'bg-white rounded-xl shadow-sm overflow-hidden transition',
                    isHighlighted && 'ring-2 ring-mars-500'
                  )}
                >
                  {/* Order Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 bg-space-50 border-b border-space-100">
                    <div className="flex flex-wrap items-center gap-4">
                      <div>
                        <p className="text-sm text-space-500">Order Number</p>
                        <p className="font-medium text-space-900">{order.orderNumber}</p>
                      </div>
                      <div className="hidden sm:block w-px h-8 bg-space-200" />
                      <div>
                        <p className="text-sm text-space-500">Date</p>
                        <p className="font-medium text-space-900">{formatDate(order.createdAt)}</p>
                      </div>
                      <div className="hidden sm:block w-px h-8 bg-space-200" />
                      <div>
                        <p className="text-sm text-space-500">Total</p>
                        <p className="font-medium text-mars-600">{formatCurrency(order.total)}</p>
                      </div>
                    </div>
                    <div className={cn(
                      'flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium',
                      status.bgColor,
                      status.color
                    )}>
                      {getStatusIcon(order.status)}
                      {status.label}
                    </div>
                  </div>

                  {/* Order Items */}
                  <div className="p-6">
                    <div className="flex flex-wrap gap-4 mb-4">
                      {order.items.slice(0, 4).map((item) => (
                        <Link
                          key={item.id}
                          to={`/products/${item.product?.slug || ''}`}
                          className="flex items-center gap-3 p-2 rounded-lg hover:bg-space-50 transition"
                        >
                          <img
                            src={item.image || 'https://via.placeholder.com/60x60'}
                            alt={item.name}
                            className="w-14 h-14 object-cover rounded"
                          />
                          <div>
                            <p className="font-medium text-space-900 text-sm line-clamp-1">{item.name}</p>
                            <p className="text-sm text-space-500">x{item.quantity}</p>
                          </div>
                        </Link>
                      ))}
                      {order.items.length > 4 && (
                        <div className="flex items-center justify-center w-14 h-14 bg-space-100 rounded text-space-500 text-sm">
                          +{order.items.length - 4}
                        </div>
                      )}
                    </div>

                    {/* Shipping Info */}
                    {order.trackingNumber && (
                      <div className="flex items-center gap-2 text-sm text-space-500 mb-4">
                        <TruckIcon className="w-4 h-4" />
                        <span>Tracking: {order.trackingNumber}</span>
                        {order.carrier && <span>({order.carrier})</span>}
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-wrap gap-3">
                      <button
                        onClick={() => setSelectedOrder(selectedOrder?.id === order.id ? null : order)}
                        className="btn-secondary btn-sm"
                      >
                        {selectedOrder?.id === order.id ? 'Hide Details' : 'View Details'}
                      </button>
                      {order.status === 'delivered' && (
                        <button className="btn-outline btn-sm">
                          Leave Review
                        </button>
                      )}
                      {(order.status === 'pending' || order.status === 'confirmed') && (
                        <button className="btn btn-sm border border-red-300 text-red-500 hover:bg-red-50">
                          Cancel Order
                        </button>
                      )}
                      {order.status === 'delivered' && (
                        <button className="btn-secondary btn-sm">
                          Buy Again
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Order Details (Expanded) */}
                  {selectedOrder?.id === order.id && (
                    <div className="border-t border-space-100 p-6 bg-space-50">
                      <div className="grid md:grid-cols-2 gap-6">
                        {/* Items */}
                        <div>
                          <h3 className="font-medium text-space-900 mb-4">Order Items</h3>
                          <ul className="space-y-3">
                            {order.items.map((item) => (
                              <li key={item.id} className="flex justify-between">
                                <div>
                                  <p className="text-space-900">{item.name}</p>
                                  <p className="text-sm text-space-500">SKU: {item.sku} × {item.quantity}</p>
                                </div>
                                <p className="font-medium">{formatCurrency(item.total)}</p>
                              </li>
                            ))}
                          </ul>
                          <div className="border-t border-space-200 mt-4 pt-4 space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-space-500">Subtotal</span>
                              <span>{formatCurrency(order.subtotal)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-space-500">Shipping</span>
                              <span>{order.shippingCost === 0 ? 'Free' : formatCurrency(order.shippingCost)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-space-500">Tax</span>
                              <span>{formatCurrency(order.tax)}</span>
                            </div>
                            {order.discount > 0 && (
                              <div className="flex justify-between text-sm text-green-600">
                                <span>Discount</span>
                                <span>-{formatCurrency(order.discount)}</span>
                              </div>
                            )}
                            <div className="flex justify-between font-semibold pt-2 border-t">
                              <span>Total</span>
                              <span className="text-mars-600">{formatCurrency(order.total)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Shipping Address */}
                        <div>
                          <h3 className="font-medium text-space-900 mb-4">Shipping Address</h3>
                          <div className="bg-white p-4 rounded-lg">
                            <p className="text-space-700">
                              {order.shippingAddress.firstName} {order.shippingAddress.lastName}<br />
                              {order.shippingAddress.street}<br />
                              {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}<br />
                              {order.shippingAddress.country}
                            </p>
                            {order.shippingAddress.phone && (
                              <p className="text-space-500 mt-2">{order.shippingAddress.phone}</p>
                            )}
                          </div>

                          <h3 className="font-medium text-space-900 mt-6 mb-4">Payment</h3>
                          <div className="bg-white p-4 rounded-lg">
                            <p className="text-space-700 capitalize">
                              {order.payment.method.replace('_', ' ')}
                            </p>
                            <p className={cn(
                              'text-sm mt-1',
                              order.payment.status === 'paid' ? 'text-green-600' : 'text-yellow-600'
                            )}>
                              {order.payment.status.charAt(0).toUpperCase() + order.payment.status.slice(1)}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
