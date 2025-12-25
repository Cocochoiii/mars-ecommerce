import { gql } from '@apollo/client'

// ==================== Fragments ====================
export const USER_FRAGMENT = gql`
  fragment UserFields on User {
    id
    email
    firstName
    lastName
    fullName
    phone
    avatar
    role
    isActive
    isEmailVerified
    createdAt
  }
`

export const PRODUCT_FRAGMENT = gql`
  fragment ProductFields on Product {
    id
    name
    slug
    description
    shortDescription
    sku
    price
    compareAtPrice
    discountPercentage
    quantity
    stockStatus
    brand
    tags
    images
    thumbnail
    averageRating
    totalReviews
    totalSold
    isActive
    isFeatured
    createdAt
  }
`

export const PRODUCT_CARD_FRAGMENT = gql`
  fragment ProductCardFields on Product {
    id
    name
    slug
    price
    compareAtPrice
    discountPercentage
    thumbnail
    images
    averageRating
    totalReviews
    stockStatus
    isFeatured
  }
`

export const CATEGORY_FRAGMENT = gql`
  fragment CategoryFields on Category {
    id
    name
    slug
    description
    image
    level
    isActive
    isFeatured
    productCount
  }
`

export const CART_FRAGMENT = gql`
  fragment CartFields on Cart {
    id
    items {
      id
      product {
        id
        name
        slug
        price
        thumbnail
        images
        stockStatus
      }
      variant {
        id
        sku
        name
        price
      }
      quantity
      price
      total
    }
    itemCount
    couponCode
    discount
    subtotal
    total
  }
`

export const ORDER_FRAGMENT = gql`
  fragment OrderFields on Order {
    id
    orderNumber
    items {
      id
      name
      sku
      price
      quantity
      total
      image
      product {
        id
        slug
      }
    }
    shippingAddress {
      firstName
      lastName
      street
      city
      state
      country
      postalCode
      phone
    }
    payment {
      method
      status
      amount
    }
    subtotal
    shippingCost
    tax
    discount
    total
    status
    trackingNumber
    carrier
    estimatedDelivery
    createdAt
    updatedAt
  }
`

// ==================== Auth Queries ====================
export const ME_QUERY = gql`
  ${USER_FRAGMENT}
  query Me {
    me {
      ...UserFields
      addresses {
        id
        type
        isDefault
        street
        city
        state
        country
        postalCode
      }
    }
  }
`

// ==================== Product Queries ====================
export const PRODUCTS_QUERY = gql`
  ${PRODUCT_CARD_FRAGMENT}
  query Products($filter: ProductFilterInput, $pagination: PaginationInput) {
    products(filter: $filter, pagination: $pagination) {
      edges {
        ...ProductCardFields
        category {
          id
          name
          slug
        }
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        totalPages
        totalCount
        currentPage
      }
    }
  }
`

export const PRODUCT_QUERY = gql`
  ${PRODUCT_FRAGMENT}
  query Product($id: ID, $slug: String) {
    product(id: $id, slug: $slug) {
      ...ProductFields
      category {
        id
        name
        slug
      }
      subcategory {
        id
        name
        slug
      }
      variants {
        id
        sku
        name
        price
        compareAtPrice
        quantity
        attributes
        images
        isActive
      }
      reviews {
        id
        user {
          id
          firstName
          lastName
          avatar
        }
        rating
        title
        comment
        isVerifiedPurchase
        helpfulVotes
        createdAt
      }
    }
  }
`

export const FEATURED_PRODUCTS_QUERY = gql`
  ${PRODUCT_CARD_FRAGMENT}
  query FeaturedProducts($limit: Int) {
    featuredProducts(limit: $limit) {
      ...ProductCardFields
    }
  }
`

export const RELATED_PRODUCTS_QUERY = gql`
  ${PRODUCT_CARD_FRAGMENT}
  query RelatedProducts($productId: ID!, $limit: Int) {
    relatedProducts(productId: $productId, limit: $limit) {
      ...ProductCardFields
    }
  }
`

export const SEARCH_PRODUCTS_QUERY = gql`
  ${PRODUCT_CARD_FRAGMENT}
  query SearchProducts($query: String!, $pagination: PaginationInput) {
    searchProducts(query: $query, pagination: $pagination) {
      edges {
        ...ProductCardFields
      }
      pageInfo {
        hasNextPage
        totalCount
        currentPage
      }
    }
  }
`

// ==================== Category Queries ====================
export const CATEGORIES_QUERY = gql`
  ${CATEGORY_FRAGMENT}
  query Categories($parentId: ID, $pagination: PaginationInput) {
    categories(parentId: $parentId, pagination: $pagination) {
      edges {
        ...CategoryFields
        children {
          id
          name
          slug
        }
      }
      pageInfo {
        totalCount
      }
    }
  }
`

export const CATEGORY_QUERY = gql`
  ${CATEGORY_FRAGMENT}
  query Category($id: ID, $slug: String) {
    category(id: $id, slug: $slug) {
      ...CategoryFields
      parent {
        id
        name
        slug
      }
      children {
        id
        name
        slug
        image
        productCount
      }
    }
  }
`

export const CATEGORY_TREE_QUERY = gql`
  query CategoryTree {
    categoryTree {
      id
      name
      slug
      image
      children {
        id
        name
        slug
      }
    }
  }
`

// ==================== Cart Queries ====================
export const CART_QUERY = gql`
  ${CART_FRAGMENT}
  query Cart {
    cart {
      ...CartFields
    }
  }
`

// ==================== Order Queries ====================
export const MY_ORDERS_QUERY = gql`
  ${ORDER_FRAGMENT}
  query MyOrders($status: OrderStatus, $pagination: PaginationInput) {
    myOrders(status: $status, pagination: $pagination) {
      edges {
        ...OrderFields
      }
      pageInfo {
        hasNextPage
        totalCount
        currentPage
      }
    }
  }
`

export const ORDER_QUERY = gql`
  ${ORDER_FRAGMENT}
  query Order($id: ID, $orderNumber: String) {
    order(id: $id, orderNumber: $orderNumber) {
      ...OrderFields
      timeline {
        status
        timestamp
        note
      }
    }
  }
`
