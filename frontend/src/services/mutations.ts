import { gql } from '@apollo/client'
import { USER_FRAGMENT, CART_FRAGMENT, ORDER_FRAGMENT } from './queries'

// ==================== Auth Mutations ====================
export const REGISTER_MUTATION = gql`
  ${USER_FRAGMENT}
  mutation Register($input: RegisterInput!) {
    register(input: $input) {
      user {
        ...UserFields
      }
      accessToken
      refreshToken
    }
  }
`

export const LOGIN_MUTATION = gql`
  ${USER_FRAGMENT}
  mutation Login($input: LoginInput!) {
    login(input: $input) {
      user {
        ...UserFields
      }
      accessToken
      refreshToken
    }
  }
`

export const LOGOUT_MUTATION = gql`
  mutation Logout {
    logout
  }
`

export const REFRESH_TOKEN_MUTATION = gql`
  mutation RefreshToken($refreshToken: String!) {
    refreshToken(refreshToken: $refreshToken) {
      accessToken
      refreshToken
    }
  }
`

export const CHANGE_PASSWORD_MUTATION = gql`
  mutation ChangePassword($currentPassword: String!, $newPassword: String!) {
    changePassword(currentPassword: $currentPassword, newPassword: $newPassword)
  }
`

// ==================== Profile Mutations ====================
export const UPDATE_PROFILE_MUTATION = gql`
  ${USER_FRAGMENT}
  mutation UpdateProfile($input: UpdateProfileInput!) {
    updateProfile(input: $input) {
      ...UserFields
    }
  }
`

export const ADD_ADDRESS_MUTATION = gql`
  mutation AddAddress($input: AddressInput!) {
    addAddress(input: $input) {
      id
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

export const UPDATE_ADDRESS_MUTATION = gql`
  mutation UpdateAddress($addressId: ID!, $input: AddressInput!) {
    updateAddress(addressId: $addressId, input: $input) {
      id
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

export const DELETE_ADDRESS_MUTATION = gql`
  mutation DeleteAddress($addressId: ID!) {
    deleteAddress(addressId: $addressId) {
      id
      addresses {
        id
      }
    }
  }
`

// ==================== Cart Mutations ====================
export const ADD_TO_CART_MUTATION = gql`
  ${CART_FRAGMENT}
  mutation AddToCart($input: CartItemInput!) {
    addToCart(input: $input) {
      ...CartFields
    }
  }
`

export const UPDATE_CART_ITEM_MUTATION = gql`
  ${CART_FRAGMENT}
  mutation UpdateCartItem($input: UpdateCartItemInput!) {
    updateCartItem(input: $input) {
      ...CartFields
    }
  }
`

export const REMOVE_FROM_CART_MUTATION = gql`
  ${CART_FRAGMENT}
  mutation RemoveFromCart($productId: ID!, $variantId: ID) {
    removeFromCart(productId: $productId, variantId: $variantId) {
      ...CartFields
    }
  }
`

export const CLEAR_CART_MUTATION = gql`
  ${CART_FRAGMENT}
  mutation ClearCart {
    clearCart {
      ...CartFields
    }
  }
`

export const APPLY_COUPON_MUTATION = gql`
  ${CART_FRAGMENT}
  mutation ApplyCoupon($code: String!) {
    applyCoupon(code: $code) {
      ...CartFields
    }
  }
`

export const REMOVE_COUPON_MUTATION = gql`
  ${CART_FRAGMENT}
  mutation RemoveCoupon {
    removeCoupon {
      ...CartFields
    }
  }
`

// ==================== Order Mutations ====================
export const CREATE_ORDER_MUTATION = gql`
  ${ORDER_FRAGMENT}
  mutation CreateOrder($input: CreateOrderInput!) {
    createOrder(input: $input) {
      ...OrderFields
    }
  }
`

export const CANCEL_ORDER_MUTATION = gql`
  ${ORDER_FRAGMENT}
  mutation CancelOrder($id: ID!, $reason: String) {
    cancelOrder(id: $id, reason: $reason) {
      ...OrderFields
    }
  }
`

// ==================== Wishlist Mutations ====================
export const ADD_TO_WISHLIST_MUTATION = gql`
  mutation AddToWishlist($productId: ID!) {
    addToWishlist(productId: $productId) {
      id
      wishlist {
        id
        name
        slug
        price
        thumbnail
      }
    }
  }
`

export const REMOVE_FROM_WISHLIST_MUTATION = gql`
  mutation RemoveFromWishlist($productId: ID!) {
    removeFromWishlist(productId: $productId) {
      id
      wishlist {
        id
      }
    }
  }
`

// ==================== Review Mutations ====================
export const ADD_REVIEW_MUTATION = gql`
  mutation AddReview($input: ReviewInput!) {
    addReview(input: $input) {
      id
      averageRating
      totalReviews
      reviews {
        id
        rating
        title
        comment
        isVerifiedPurchase
        createdAt
        user {
          id
          firstName
          lastName
        }
      }
    }
  }
`
