// User Types
export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  fullName: string
  phone?: string
  avatar?: string
  role: 'customer' | 'admin' | 'vendor'
  isActive: boolean
  isEmailVerified: boolean
  addresses: Address[]
  wishlist: Product[]
  createdAt: string
  updatedAt: string
}

export interface Address {
  id: string
  type: 'shipping' | 'billing'
  isDefault: boolean
  street: string
  city: string
  state: string
  country: string
  postalCode: string
}

// Product Types
export interface Product {
  id: string
  name: string
  slug: string
  description: string
  shortDescription?: string
  sku: string
  price: number
  compareAtPrice?: number
  discountPercentage?: number
  quantity: number
  lowStockThreshold: number
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock'
  category: Category
  subcategory?: Category
  brand?: string
  tags: string[]
  images: string[]
  thumbnail?: string
  variants: ProductVariant[]
  reviews: Review[]
  averageRating: number
  totalReviews: number
  totalSold: number
  viewCount: number
  isActive: boolean
  isFeatured: boolean
  isDigital: boolean
  weight?: number
  dimensions?: Dimensions
  createdAt: string
  updatedAt: string
}

export interface ProductVariant {
  id: string
  sku: string
  name: string
  price: number
  compareAtPrice?: number
  quantity: number
  attributes?: Record<string, string>
  images: string[]
  isActive: boolean
}

export interface Review {
  id: string
  user: User
  rating: number
  title?: string
  comment: string
  isVerifiedPurchase: boolean
  helpfulVotes: number
  createdAt: string
  updatedAt: string
}

export interface Dimensions {
  length?: number
  width?: number
  height?: number
}

// Category Types
export interface Category {
  id: string
  name: string
  slug: string
  description?: string
  image?: string
  parent?: Category
  children: Category[]
  level: number
  order: number
  isActive: boolean
  isFeatured: boolean
  productCount: number
  createdAt: string
  updatedAt: string
}

// Cart Types
export interface Cart {
  id: string
  items: CartItem[]
  itemCount: number
  couponCode?: string
  discount: number
  subtotal: number
  total: number
  createdAt: string
  updatedAt: string
}

export interface CartItem {
  id: string
  product: Product
  variant?: ProductVariant
  quantity: number
  price: number
  total: number
}

// Order Types
export interface Order {
  id: string
  orderNumber: string
  user: User
  items: OrderItem[]
  shippingAddress: ShippingAddress
  billingAddress?: ShippingAddress
  payment: PaymentInfo
  subtotal: number
  shippingCost: number
  tax: number
  discount: number
  total: number
  couponCode?: string
  status: OrderStatus
  timeline: OrderTimeline[]
  trackingNumber?: string
  carrier?: string
  estimatedDelivery?: string
  deliveredAt?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface OrderItem {
  id: string
  product: Product
  variant?: ProductVariant
  name: string
  sku: string
  price: number
  quantity: number
  total: number
  image?: string
}

export interface ShippingAddress {
  firstName: string
  lastName: string
  street: string
  city: string
  state: string
  country: string
  postalCode: string
  phone?: string
}

export interface PaymentInfo {
  method: 'credit_card' | 'paypal' | 'stripe' | 'cod'
  transactionId?: string
  status: 'pending' | 'paid' | 'failed' | 'refunded'
  paidAt?: string
  amount: number
}

export interface OrderTimeline {
  status: string
  timestamp: string
  note?: string
}

export type OrderStatus = 
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'

// Auth Types
export interface AuthPayload {
  user: User
  accessToken: string
  refreshToken: string
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  email: string
  password: string
  firstName: string
  lastName: string
  phone?: string
}

// Pagination Types
export interface PageInfo {
  hasNextPage: boolean
  hasPreviousPage: boolean
  totalPages: number
  totalCount: number
  currentPage: number
}

export interface PaginatedResult<T> {
  edges: T[]
  pageInfo: PageInfo
}

export interface PaginationInput {
  page?: number
  limit?: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface ProductFilter {
  category?: string
  subcategory?: string
  brand?: string
  minPrice?: number
  maxPrice?: number
  inStock?: boolean
  isFeatured?: boolean
  tags?: string[]
  search?: string
}
