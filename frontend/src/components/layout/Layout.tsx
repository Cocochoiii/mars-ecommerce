import { Outlet } from 'react-router-dom'
import { useEffect } from 'react'
import { useQuery } from '@apollo/client'
import { Header } from './Header'
import { Footer } from './Footer'
import { CartDrawer } from '../cart/CartDrawer'
import { ME_QUERY, CART_QUERY } from '../../services/queries'
import { useAuthStore } from '../../store/authStore'
import { useCartStore } from '../../store/cartStore'

console.log('Layout.tsx loaded')

export function Layout() {
  console.log('Layout component rendering')
  
  const { token, setUser, setLoading } = useAuthStore()
  const { setCart } = useCartStore()

  // Fetch current user if token exists
  const { loading: userLoading } = useQuery(ME_QUERY, {
    skip: !token,
    onCompleted: (data) => {
      if (data?.me) setUser(data.me)
    },
    onError: (err) => {
      console.error('ME_QUERY error:', err)
      setUser(null)
    },
  })

  // Fetch cart
  const { loading: cartLoading } = useQuery(CART_QUERY, {
    onCompleted: (data) => {
      if (data?.cart) setCart(data.cart)
    },
    onError: (err) => {
      console.error('CART_QUERY error:', err)
    },
  })

  useEffect(() => {
    if (!token) {
      setLoading(false)
    }
  }, [token, setLoading])

  useEffect(() => {
    if (!userLoading && !cartLoading) {
      setLoading(false)
    }
  }, [userLoading, cartLoading, setLoading])

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  )
}
