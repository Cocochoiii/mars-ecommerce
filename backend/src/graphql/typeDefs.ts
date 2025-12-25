import { gql } from 'graphql-tag';

export const typeDefs = gql`
  scalar DateTime
  scalar JSON

  # ==================== ENUMS ====================
  enum UserRole {
    customer
    admin
    vendor
  }

  enum AuthProvider {
    local
    google
  }

  enum AddressType {
    shipping
    billing
  }

  enum OrderStatus {
    pending
    confirmed
    processing
    shipped
    delivered
    cancelled
    refunded
  }

  enum PaymentMethod {
    credit_card
    paypal
    stripe
    cod
  }

  enum PaymentStatus {
    pending
    paid
    failed
    refunded
  }

  enum StockStatus {
    in_stock
    low_stock
    out_of_stock
  }

  enum SortOrder {
    asc
    desc
  }

  # ==================== TYPES ====================
  type User {
    id: ID!
    email: String!
    firstName: String!
    lastName: String!
    fullName: String!
    phone: String
    avatar: String
    role: UserRole!
    isActive: Boolean!
    isEmailVerified: Boolean!
    authProvider: AuthProvider!
    addresses: [Address!]!
    wishlist: [Product!]!
    orderCount: Int!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Address {
    id: ID!
    type: AddressType!
    isDefault: Boolean!
    street: String!
    city: String!
    state: String!
    country: String!
    postalCode: String!
  }

  type Category {
    id: ID!
    name: String!
    slug: String!
    description: String
    image: String
    parent: Category
    children: [Category!]!
    ancestors: [Category!]!
    level: Int!
    order: Int!
    isActive: Boolean!
    isFeatured: Boolean!
    productCount: Int!
    seoTitle: String
    seoDescription: String
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Product {
    id: ID!
    name: String!
    slug: String!
    description: String!
    shortDescription: String
    sku: String!
    price: Float!
    compareAtPrice: Float
    discountPercentage: Int
    quantity: Int!
    lowStockThreshold: Int!
    stockStatus: StockStatus!
    category: Category!
    subcategory: Category
    brand: String
    vendor: User
    tags: [String!]!
    images: [String!]!
    thumbnail: String
    variants: [ProductVariant!]!
    attributes: JSON
    specifications: JSON
    reviews: [Review!]!
    averageRating: Float!
    totalReviews: Int!
    totalSold: Int!
    viewCount: Int!
    isActive: Boolean!
    isFeatured: Boolean!
    isDigital: Boolean!
    weight: Float
    dimensions: Dimensions
    seoTitle: String
    seoDescription: String
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type ProductVariant {
    id: ID!
    sku: String!
    name: String!
    price: Float!
    compareAtPrice: Float
    quantity: Int!
    attributes: JSON
    images: [String!]!
    isActive: Boolean!
  }

  type Review {
    id: ID!
    user: User!
    rating: Int!
    title: String
    comment: String!
    isVerifiedPurchase: Boolean!
    helpfulVotes: Int!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Dimensions {
    length: Float
    width: Float
    height: Float
  }

  type Order {
    id: ID!
    orderNumber: String!
    user: User!
    items: [OrderItem!]!
    shippingAddress: ShippingAddress!
    billingAddress: ShippingAddress
    payment: PaymentInfo!
    subtotal: Float!
    shippingCost: Float!
    tax: Float!
    discount: Float!
    total: Float!
    couponCode: String
    status: OrderStatus!
    timeline: [OrderTimeline!]!
    trackingNumber: String
    carrier: String
    estimatedDelivery: DateTime
    deliveredAt: DateTime
    notes: String
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type OrderItem {
    id: ID!
    product: Product!
    variant: ProductVariant
    name: String!
    sku: String!
    price: Float!
    quantity: Int!
    total: Float!
    image: String
  }

  type ShippingAddress {
    firstName: String!
    lastName: String!
    street: String!
    city: String!
    state: String!
    country: String!
    postalCode: String!
    phone: String
  }

  type PaymentInfo {
    method: PaymentMethod!
    transactionId: String
    status: PaymentStatus!
    paidAt: DateTime
    amount: Float!
  }

  type OrderTimeline {
    status: String!
    timestamp: DateTime!
    note: String
  }

  type Cart {
    id: ID!
    items: [CartItem!]!
    itemCount: Int!
    couponCode: String
    discount: Float!
    subtotal: Float!
    total: Float!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type CartItem {
    id: ID!
    product: Product!
    variant: ProductVariant
    quantity: Int!
    price: Float!
    total: Float!
  }

  # ==================== AUTH ====================
  type AuthPayload {
    user: User!
    accessToken: String!
    refreshToken: String!
  }

  type TokenPayload {
    accessToken: String!
    refreshToken: String!
  }

  # ==================== PAGINATION ====================
  type PageInfo {
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
    totalPages: Int!
    totalCount: Int!
    currentPage: Int!
  }

  type ProductConnection {
    edges: [Product!]!
    pageInfo: PageInfo!
  }

  type OrderConnection {
    edges: [Order!]!
    pageInfo: PageInfo!
  }

  type CategoryConnection {
    edges: [Category!]!
    pageInfo: PageInfo!
  }

  type UserConnection {
    edges: [User!]!
    pageInfo: PageInfo!
  }

  # ==================== INPUTS ====================
  input RegisterInput {
    email: String!
    password: String!
    firstName: String!
    lastName: String!
    phone: String
  }

  input LoginInput {
    email: String!
    password: String!
  }

  input UpdateProfileInput {
    firstName: String
    lastName: String
    phone: String
    avatar: String
  }

  input AddressInput {
    type: AddressType!
    isDefault: Boolean
    street: String!
    city: String!
    state: String!
    country: String!
    postalCode: String!
  }

  input ProductInput {
    name: String!
    description: String!
    shortDescription: String
    sku: String!
    price: Float!
    compareAtPrice: Float
    quantity: Int
    category: ID!
    subcategory: ID
    brand: String
    tags: [String!]
    images: [String!]
    isActive: Boolean
    isFeatured: Boolean
  }

  input UpdateProductInput {
    name: String
    description: String
    shortDescription: String
    price: Float
    compareAtPrice: Float
    quantity: Int
    category: ID
    subcategory: ID
    brand: String
    tags: [String!]
    images: [String!]
    isActive: Boolean
    isFeatured: Boolean
  }

  input CategoryInput {
    name: String!
    description: String
    image: String
    parent: ID
    order: Int
    isActive: Boolean
    isFeatured: Boolean
  }

  input UpdateCategoryInput {
    name: String
    description: String
    image: String
    parent: ID
    order: Int
    isActive: Boolean
    isFeatured: Boolean
  }

  input CartItemInput {
    productId: ID!
    variantId: ID
    quantity: Int!
  }

  input UpdateCartItemInput {
    productId: ID!
    variantId: ID
    quantity: Int!
  }

  input ShippingAddressInput {
    firstName: String!
    lastName: String!
    street: String!
    city: String!
    state: String!
    country: String!
    postalCode: String!
    phone: String
  }

  input CreateOrderInput {
    shippingAddress: ShippingAddressInput!
    billingAddress: ShippingAddressInput
    paymentMethod: PaymentMethod!
    couponCode: String
    notes: String
  }

  input UpdateOrderStatusInput {
    status: OrderStatus!
    note: String
    trackingNumber: String
    carrier: String
    estimatedDelivery: DateTime
  }

  input ReviewInput {
    productId: ID!
    rating: Int!
    title: String
    comment: String!
  }

  input ProductFilterInput {
    category: ID
    subcategory: ID
    brand: String
    minPrice: Float
    maxPrice: Float
    inStock: Boolean
    isFeatured: Boolean
    tags: [String!]
    search: String
  }

  input PaginationInput {
    page: Int = 1
    limit: Int = 20
    sortBy: String
    sortOrder: SortOrder = desc
  }

  # ==================== QUERIES ====================
  type Query {
    # Auth
    me: User

    # Users (Admin)
    user(id: ID!): User
    users(pagination: PaginationInput, role: UserRole): UserConnection!

    # Products
    product(id: ID, slug: String): Product
    products(filter: ProductFilterInput, pagination: PaginationInput): ProductConnection!
    featuredProducts(limit: Int = 10): [Product!]!
    relatedProducts(productId: ID!, limit: Int = 5): [Product!]!
    searchProducts(query: String!, pagination: PaginationInput): ProductConnection!

    # Categories
    category(id: ID, slug: String): Category
    categories(parentId: ID, pagination: PaginationInput): CategoryConnection!
    categoryTree: [Category!]!

    # Orders
    order(id: ID, orderNumber: String): Order
    orders(status: OrderStatus, pagination: PaginationInput): OrderConnection!
    myOrders(status: OrderStatus, pagination: PaginationInput): OrderConnection!

    # Cart
    cart: Cart

    # Stats (Admin)
    dashboardStats: DashboardStats!
  }

  type DashboardStats {
    totalUsers: Int!
    totalProducts: Int!
    totalOrders: Int!
    totalRevenue: Float!
    pendingOrders: Int!
    lowStockProducts: Int!
    recentOrders: [Order!]!
  }

  # ==================== MUTATIONS ====================
  type Mutation {
    # Auth
    register(input: RegisterInput!): AuthPayload!
    login(input: LoginInput!): AuthPayload!
    refreshToken(refreshToken: String!): TokenPayload!
    logout: Boolean!
    changePassword(currentPassword: String!, newPassword: String!): Boolean!

    # Profile
    updateProfile(input: UpdateProfileInput!): User!
    addAddress(input: AddressInput!): User!
    updateAddress(addressId: ID!, input: AddressInput!): User!
    deleteAddress(addressId: ID!): User!

    # Products (Admin/Vendor)
    createProduct(input: ProductInput!): Product!
    updateProduct(id: ID!, input: UpdateProductInput!): Product!
    deleteProduct(id: ID!): Boolean!
    addReview(input: ReviewInput!): Product!

    # Categories (Admin)
    createCategory(input: CategoryInput!): Category!
    updateCategory(id: ID!, input: UpdateCategoryInput!): Category!
    deleteCategory(id: ID!): Boolean!

    # Cart
    addToCart(input: CartItemInput!): Cart!
    updateCartItem(input: UpdateCartItemInput!): Cart!
    removeFromCart(productId: ID!, variantId: ID): Cart!
    clearCart: Cart!
    applyCoupon(code: String!): Cart!
    removeCoupon: Cart!

    # Orders
    createOrder(input: CreateOrderInput!): Order!
    updateOrderStatus(id: ID!, input: UpdateOrderStatusInput!): Order!
    cancelOrder(id: ID!, reason: String): Order!

    # Wishlist
    addToWishlist(productId: ID!): User!
    removeFromWishlist(productId: ID!): User!
  }

  # ==================== SUBSCRIPTIONS ====================
  type Subscription {
    orderStatusChanged(orderId: ID!): Order!
    newOrder: Order!
    productStockChanged(productId: ID!): Product!
  }
`;

export default typeDefs;
