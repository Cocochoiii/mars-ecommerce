import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useMutation } from '@apollo/client'
import { CreditCardIcon, TruckIcon, LockClosedIcon } from '@heroicons/react/24/outline'
import toast from 'react-hot-toast'
import { useCartStore } from '../store/cartStore'
import { useAuthStore } from '../store/authStore'
import { CREATE_ORDER_MUTATION } from '../services/mutations'
import { CART_QUERY } from '../services/queries'
import { formatCurrency, getProductImage, cn } from '../utils/helpers'

type Step = 'shipping' | 'payment' | 'review'

interface ShippingForm {
  firstName: string
  lastName: string
  email: string
  phone: string
  street: string
  city: string
  state: string
  country: string
  postalCode: string
}

export function CheckoutPage() {
  const navigate = useNavigate()
  const { cart, setCart } = useCartStore()
  const { isAuthenticated, user } = useAuthStore()

  const [step, setStep] = useState<Step>('shipping')
  const [paymentMethod, setPaymentMethod] = useState('credit_card')
  const [shippingForm, setShippingForm] = useState<ShippingForm>({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    street: '',
    city: '',
    state: '',
    country: 'United States',
    postalCode: '',
  })

  const [createOrder, { loading }] = useMutation(CREATE_ORDER_MUTATION, {
    refetchQueries: [{ query: CART_QUERY }],
    onCompleted: (data) => {
      setCart(null)
      toast.success('Order placed successfully!')
      navigate(`/orders?order=${data.createOrder.orderNumber}`)
    },
    onError: (error) => {
      toast.error(error.message || 'Failed to place order')
    },
  })

  if (!cart || cart.items.length === 0) {
    return (
      <div className="container-custom py-16 text-center">
        <h1 className="text-2xl font-bold text-space-900 mb-4">Your cart is empty</h1>
        <Link to="/products" className="btn-primary">
          Continue Shopping
        </Link>
      </div>
    )
  }

  const handleShippingSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setStep('payment')
  }

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setStep('review')
  }

  const handlePlaceOrder = () => {
    createOrder({
      variables: {
        input: {
          shippingAddress: {
            firstName: shippingForm.firstName,
            lastName: shippingForm.lastName,
            street: shippingForm.street,
            city: shippingForm.city,
            state: shippingForm.state,
            country: shippingForm.country,
            postalCode: shippingForm.postalCode,
            phone: shippingForm.phone,
          },
          paymentMethod,
        },
      },
    })
  }

  const steps = [
    { id: 'shipping', label: 'Shipping', icon: TruckIcon },
    { id: 'payment', label: 'Payment', icon: CreditCardIcon },
    { id: 'review', label: 'Review', icon: LockClosedIcon },
  ]

  return (
    <div className="bg-space-50 min-h-screen py-8">
      <div className="container-custom">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center">
            {steps.map((s, index) => (
              <div key={s.id} className="flex items-center">
                <div
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-full transition',
                    step === s.id
                      ? 'bg-mars-500 text-white'
                      : steps.findIndex((x) => x.id === step) > index
                      ? 'bg-green-500 text-white'
                      : 'bg-space-200 text-space-500'
                  )}
                >
                  <s.icon className="w-5 h-5" />
                  <span className="hidden sm:inline font-medium">{s.label}</span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      'w-12 h-1 mx-2',
                      steps.findIndex((x) => x.id === step) > index
                        ? 'bg-green-500'
                        : 'bg-space-200'
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Form Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-sm p-6">
              {/* Shipping Step */}
              {step === 'shipping' && (
                <form onSubmit={handleShippingSubmit}>
                  <h2 className="text-xl font-semibold text-space-900 mb-6">Shipping Information</h2>
                  
                  {!isAuthenticated && (
                    <div className="bg-mars-50 border border-mars-200 rounded-lg p-4 mb-6">
                      <p className="text-mars-700">
                        <Link to="/login" className="font-medium underline">Sign in</Link> for a faster checkout experience
                      </p>
                    </div>
                  )}

                  <div className="grid sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">First Name</label>
                      <input
                        type="text"
                        required
                        value={shippingForm.firstName}
                        onChange={(e) => setShippingForm({ ...shippingForm, firstName: e.target.value })}
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">Last Name</label>
                      <input
                        type="text"
                        required
                        value={shippingForm.lastName}
                        onChange={(e) => setShippingForm({ ...shippingForm, lastName: e.target.value })}
                        className="input"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">Email</label>
                      <input
                        type="email"
                        required
                        value={shippingForm.email}
                        onChange={(e) => setShippingForm({ ...shippingForm, email: e.target.value })}
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">Phone</label>
                      <input
                        type="tel"
                        value={shippingForm.phone}
                        onChange={(e) => setShippingForm({ ...shippingForm, phone: e.target.value })}
                        className="input"
                      />
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-space-700 mb-1">Street Address</label>
                    <input
                      type="text"
                      required
                      value={shippingForm.street}
                      onChange={(e) => setShippingForm({ ...shippingForm, street: e.target.value })}
                      className="input"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 mb-4">
                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">City</label>
                      <input
                        type="text"
                        required
                        value={shippingForm.city}
                        onChange={(e) => setShippingForm({ ...shippingForm, city: e.target.value })}
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">State/Province</label>
                      <input
                        type="text"
                        required
                        value={shippingForm.state}
                        onChange={(e) => setShippingForm({ ...shippingForm, state: e.target.value })}
                        className="input"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">Country</label>
                      <select
                        value={shippingForm.country}
                        onChange={(e) => setShippingForm({ ...shippingForm, country: e.target.value })}
                        className="input"
                      >
                        <option>United States</option>
                        <option>Canada</option>
                        <option>United Kingdom</option>
                        <option>Australia</option>
                        <option>Germany</option>
                        <option>France</option>
                        <option>Japan</option>
                        <option>China</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-space-700 mb-1">Postal Code</label>
                      <input
                        type="text"
                        required
                        value={shippingForm.postalCode}
                        onChange={(e) => setShippingForm({ ...shippingForm, postalCode: e.target.value })}
                        className="input"
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn-primary w-full py-3">
                    Continue to Payment
                  </button>
                </form>
              )}

              {/* Payment Step */}
              {step === 'payment' && (
                <form onSubmit={handlePaymentSubmit}>
                  <h2 className="text-xl font-semibold text-space-900 mb-6">Payment Method</h2>

                  <div className="space-y-4 mb-6">
                    {[
                      { id: 'credit_card', label: 'Credit Card', desc: 'Pay with Visa, Mastercard, or Amex' },
                      { id: 'paypal', label: 'PayPal', desc: 'Pay with your PayPal account' },
                      { id: 'stripe', label: 'Stripe', desc: 'Secure payment via Stripe' },
                      { id: 'cod', label: 'Cash on Delivery', desc: 'Pay when you receive' },
                    ].map((method) => (
                      <label
                        key={method.id}
                        className={cn(
                          'flex items-center gap-4 p-4 border rounded-lg cursor-pointer transition',
                          paymentMethod === method.id
                            ? 'border-mars-500 bg-mars-50'
                            : 'border-space-200 hover:border-space-300'
                        )}
                      >
                        <input
                          type="radio"
                          name="payment"
                          value={method.id}
                          checked={paymentMethod === method.id}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="text-mars-500 focus:ring-mars-500"
                        />
                        <div>
                          <p className="font-medium text-space-900">{method.label}</p>
                          <p className="text-sm text-space-500">{method.desc}</p>
                        </div>
                      </label>
                    ))}
                  </div>

                  {paymentMethod === 'credit_card' && (
                    <div className="bg-space-50 rounded-lg p-4 mb-6">
                      <div className="mb-4">
                        <label className="block text-sm font-medium text-space-700 mb-1">Card Number</label>
                        <input
                          type="text"
                          placeholder="1234 5678 9012 3456"
                          className="input"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-medium text-space-700 mb-1">Expiry</label>
                          <input type="text" placeholder="MM/YY" className="input" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-space-700 mb-1">CVC</label>
                          <input type="text" placeholder="123" className="input" />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => setStep('shipping')}
                      className="btn-secondary flex-1 py-3"
                    >
                      Back
                    </button>
                    <button type="submit" className="btn-primary flex-1 py-3">
                      Review Order
                    </button>
                  </div>
                </form>
              )}

              {/* Review Step */}
              {step === 'review' && (
                <div>
                  <h2 className="text-xl font-semibold text-space-900 mb-6">Review Your Order</h2>

                  {/* Shipping Info */}
                  <div className="mb-6 p-4 bg-space-50 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium text-space-900">Shipping Address</h3>
                      <button
                        onClick={() => setStep('shipping')}
                        className="text-sm text-mars-500 hover:text-mars-600"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-space-600">
                      {shippingForm.firstName} {shippingForm.lastName}<br />
                      {shippingForm.street}<br />
                      {shippingForm.city}, {shippingForm.state} {shippingForm.postalCode}<br />
                      {shippingForm.country}
                    </p>
                  </div>

                  {/* Payment Info */}
                  <div className="mb-6 p-4 bg-space-50 rounded-lg">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-medium text-space-900">Payment Method</h3>
                      <button
                        onClick={() => setStep('payment')}
                        className="text-sm text-mars-500 hover:text-mars-600"
                      >
                        Edit
                      </button>
                    </div>
                    <p className="text-space-600 capitalize">{paymentMethod.replace('_', ' ')}</p>
                  </div>

                  {/* Order Items */}
                  <div className="mb-6">
                    <h3 className="font-medium text-space-900 mb-4">Order Items</h3>
                    <ul className="divide-y divide-space-100">
                      {cart.items.map((item) => (
                        <li key={item.id} className="flex gap-4 py-4">
                          <img
                            src={getProductImage(item.product.images, item.product.thumbnail || undefined)}
                            alt={item.product.name}
                            className="w-16 h-16 object-cover rounded"
                          />
                          <div className="flex-1">
                            <p className="font-medium text-space-900">{item.product.name}</p>
                            <p className="text-sm text-space-500">Qty: {item.quantity}</p>
                          </div>
                          <p className="font-medium text-space-900">{formatCurrency(item.total)}</p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex gap-4">
                    <button
                      onClick={() => setStep('payment')}
                      className="btn-secondary flex-1 py-3"
                    >
                      Back
                    </button>
                    <button
                      onClick={handlePlaceOrder}
                      disabled={loading}
                      className="btn-primary flex-1 py-3"
                    >
                      {loading ? 'Processing...' : 'Place Order'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Order Summary */}
          <div>
            <div className="bg-white rounded-xl shadow-sm p-6 sticky top-24">
              <h2 className="text-lg font-semibold text-space-900 mb-6">Order Summary</h2>

              <ul className="divide-y divide-space-100 mb-6">
                {cart.items.map((item) => (
                  <li key={item.id} className="flex gap-3 py-3">
                    <div className="relative">
                      <img
                        src={getProductImage(item.product.images, item.product.thumbnail || undefined)}
                        alt=""
                        className="w-12 h-12 object-cover rounded"
                      />
                      <span className="absolute -top-2 -right-2 w-5 h-5 bg-space-500 text-white text-xs rounded-full flex items-center justify-center">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-space-900 truncate">{item.product.name}</p>
                      <p className="text-sm text-space-500">{formatCurrency(item.price)}</p>
                    </div>
                    <p className="text-sm font-medium">{formatCurrency(item.total)}</p>
                  </li>
                ))}
              </ul>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-space-500">Subtotal</span>
                  <span>{formatCurrency(cart.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-space-500">Shipping</span>
                  <span className="text-green-600">Free</span>
                </div>
                {cart.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>-{formatCurrency(cart.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-lg font-semibold pt-3 border-t">
                  <span>Total</span>
                  <span className="text-mars-600">{formatCurrency(cart.total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
