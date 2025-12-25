import { create } from 'zustand'
import type { Cart, CartItem } from '../types'

interface CartState {
  cart: Cart | null
  isOpen: boolean
  isLoading: boolean
  setCart: (cart: Cart | null) => void
  addItem: (item: CartItem) => void
  removeItem: (productId: string, variantId?: string) => void
  updateQuantity: (productId: string, quantity: number, variantId?: string) => void
  clearCart: () => void
  openCart: () => void
  closeCart: () => void
  toggleCart: () => void
  setLoading: (loading: boolean) => void
}

export const useCartStore = create<CartState>((set) => ({
  cart: null,
  isOpen: false,
  isLoading: false,
  
  setCart: (cart) => set({ cart }),
  
  addItem: (item) =>
    set((state) => {
      if (!state.cart) return state
      
      const existingIndex = state.cart.items.findIndex(
        (i) => i.product.id === item.product.id && i.variant?.id === item.variant?.id
      )
      
      if (existingIndex > -1) {
        const newItems = [...state.cart.items]
        newItems[existingIndex] = {
          ...newItems[existingIndex],
          quantity: newItems[existingIndex].quantity + item.quantity,
          total: (newItems[existingIndex].quantity + item.quantity) * newItems[existingIndex].price,
        }
        
        return {
          cart: {
            ...state.cart,
            items: newItems,
            itemCount: state.cart.itemCount + item.quantity,
            subtotal: state.cart.subtotal + item.price * item.quantity,
            total: state.cart.total + item.price * item.quantity,
          },
        }
      }
      
      return {
        cart: {
          ...state.cart,
          items: [...state.cart.items, item],
          itemCount: state.cart.itemCount + item.quantity,
          subtotal: state.cart.subtotal + item.total,
          total: state.cart.total + item.total,
        },
      }
    }),
  
  removeItem: (productId, variantId) =>
    set((state) => {
      if (!state.cart) return state
      
      const item = state.cart.items.find(
        (i) => i.product.id === productId && i.variant?.id === variantId
      )
      
      if (!item) return state
      
      return {
        cart: {
          ...state.cart,
          items: state.cart.items.filter(
            (i) => !(i.product.id === productId && i.variant?.id === variantId)
          ),
          itemCount: state.cart.itemCount - item.quantity,
          subtotal: state.cart.subtotal - item.total,
          total: state.cart.total - item.total + state.cart.discount,
        },
      }
    }),
  
  updateQuantity: (productId, quantity, variantId) =>
    set((state) => {
      if (!state.cart) return state
      
      const itemIndex = state.cart.items.findIndex(
        (i) => i.product.id === productId && i.variant?.id === variantId
      )
      
      if (itemIndex === -1) return state
      
      const item = state.cart.items[itemIndex]
      const quantityDiff = quantity - item.quantity
      const priceDiff = item.price * quantityDiff
      
      const newItems = [...state.cart.items]
      newItems[itemIndex] = {
        ...item,
        quantity,
        total: item.price * quantity,
      }
      
      return {
        cart: {
          ...state.cart,
          items: newItems,
          itemCount: state.cart.itemCount + quantityDiff,
          subtotal: state.cart.subtotal + priceDiff,
          total: state.cart.total + priceDiff,
        },
      }
    }),
  
  clearCart: () =>
    set((state) => ({
      cart: state.cart
        ? {
            ...state.cart,
            items: [],
            itemCount: 0,
            subtotal: 0,
            discount: 0,
            total: 0,
            couponCode: undefined,
          }
        : null,
    })),
  
  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),
  toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
  setLoading: (isLoading) => set({ isLoading }),
}))
