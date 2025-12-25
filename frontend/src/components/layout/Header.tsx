import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@apollo/client'
import {
  MagnifyingGlassIcon,
  ShoppingBagIcon,
  UserIcon,
  Bars3Icon,
  XMarkIcon,
  HeartIcon,
} from '@heroicons/react/24/outline'
import { useAuthStore } from '../../store/authStore'
import { useCartStore } from '../../store/cartStore'
import { CATEGORY_TREE_QUERY } from '../../services/queries'
import type { Category } from '../../types'

console.log('Header.tsx loaded')

export function Header() {
  console.log('Header component rendering')
  
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const navigate = useNavigate()

  const { isAuthenticated, user, logout } = useAuthStore()
  const { cart, openCart } = useCartStore()

  const { data: categoriesData } = useQuery(CATEGORY_TREE_QUERY, {
    onError: (err) => console.error('CATEGORY_TREE_QUERY error:', err),
  })
  const categories: Category[] = categoriesData?.categoryTree || []

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`)
      setSearchQuery('')
      setIsSearchOpen(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      {/* Top bar */}
      <div className="bg-gradient-to-r from-amber-800 to-orange-700 text-white text-sm">
        <div className="container-custom py-2 flex items-center justify-between">
          <p>🍫 Free shipping on orders over $35! Official Mars® Store</p>
          <div className="hidden md:flex items-center gap-4">
            <Link to="/orders" className="hover:text-yellow-300 transition">Track Order</Link>
            <span className="text-orange-300">|</span>
            <Link to="/profile" className="hover:text-yellow-300 transition">Help Center</Link>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="container-custom">
        <div className="flex items-center justify-between h-16 md:h-20">
          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 -ml-2"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? (
              <XMarkIcon className="w-6 h-6" />
            ) : (
              <Bars3Icon className="w-6 h-6" />
            )}
          </button>

          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-gradient-mars flex items-center justify-center">
              <span className="text-white font-bold text-lg">M</span>
            </div>
            <span className="font-display font-bold text-2xl text-gradient hidden sm:block">
              MARS
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-space-600 hover:text-mars-500 font-medium transition">
              Home
            </Link>
            <div className="relative group">
              <Link to="/products" className="text-space-600 hover:text-mars-500 font-medium transition flex items-center gap-1">
                Products
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </Link>
              {/* Dropdown */}
              <div className="absolute top-full left-0 w-64 bg-white shadow-lg rounded-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform translate-y-2 group-hover:translate-y-0">
                {categories.slice(0, 6).map((category) => (
                  <Link
                    key={category.id}
                    to={`/category/${category.slug}`}
                    className="block px-4 py-2 text-space-600 hover:bg-mars-50 hover:text-mars-600 transition"
                  >
                    {category.name}
                  </Link>
                ))}
                <div className="border-t border-space-100 mt-2 pt-2">
                  <Link
                    to="/products"
                    className="block px-4 py-2 text-mars-500 font-medium hover:bg-mars-50 transition"
                  >
                    View All Products →
                  </Link>
                </div>
              </div>
            </div>
            {categories.slice(0, 3).map((category) => (
              <Link
                key={category.id}
                to={`/category/${category.slug}`}
                className="text-space-600 hover:text-mars-500 font-medium transition"
              >
                {category.name}
              </Link>
            ))}
          </nav>

          {/* Right side icons */}
          <div className="flex items-center gap-2 md:gap-4">
            {/* Search */}
            <button
              className="p-2 hover:bg-space-100 rounded-full transition"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
            >
              <MagnifyingGlassIcon className="w-6 h-6 text-space-600" />
            </button>

            {/* Wishlist */}
            <Link to="/profile" className="hidden md:block p-2 hover:bg-space-100 rounded-full transition">
              <HeartIcon className="w-6 h-6 text-space-600" />
            </Link>

            {/* User */}
            <div className="relative group">
              <button className="p-2 hover:bg-space-100 rounded-full transition">
                <UserIcon className="w-6 h-6 text-space-600" />
              </button>
              <div className="absolute top-full right-0 w-48 bg-white shadow-lg rounded-lg py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform translate-y-2 group-hover:translate-y-0">
                {isAuthenticated ? (
                  <>
                    <div className="px-4 py-2 border-b border-space-100">
                      <p className="font-medium text-space-900">{user?.fullName}</p>
                      <p className="text-sm text-space-500">{user?.email}</p>
                    </div>
                    <Link to="/profile" className="block px-4 py-2 text-space-600 hover:bg-mars-50 transition">
                      My Profile
                    </Link>
                    <Link to="/orders" className="block px-4 py-2 text-space-600 hover:bg-mars-50 transition">
                      My Orders
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="block w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 transition"
                    >
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/login" className="block px-4 py-2 text-space-600 hover:bg-mars-50 transition">
                      Sign In
                    </Link>
                    <Link to="/register" className="block px-4 py-2 text-space-600 hover:bg-mars-50 transition">
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Cart */}
            <button
              className="p-2 hover:bg-space-100 rounded-full transition relative"
              onClick={openCart}
            >
              <ShoppingBagIcon className="w-6 h-6 text-space-600" />
              {cart && cart.itemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-mars-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                  {cart.itemCount > 99 ? '99+' : cart.itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search bar */}
        {isSearchOpen && (
          <div className="py-4 border-t border-space-100 animate-slide-down">
            <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search for products..."
                className="input pl-12 pr-4"
                autoFocus
              />
              <MagnifyingGlassIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-space-400" />
            </form>
          </div>
        )}
      </div>

      {/* Mobile menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-t border-space-100 animate-slide-down">
          <nav className="container-custom py-4 space-y-2">
            <Link
              to="/"
              className="block py-2 text-space-700 hover:text-mars-500 font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              Home
            </Link>
            <Link
              to="/products"
              className="block py-2 text-space-700 hover:text-mars-500 font-medium"
              onClick={() => setIsMenuOpen(false)}
            >
              All Products
            </Link>
            {categories.map((category) => (
              <Link
                key={category.id}
                to={`/category/${category.slug}`}
                className="block py-2 text-space-600 hover:text-mars-500"
                onClick={() => setIsMenuOpen(false)}
              >
                {category.name}
              </Link>
            ))}
            <div className="border-t border-space-100 pt-4 mt-4">
              {isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    className="block py-2 text-space-600 hover:text-mars-500"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    My Profile
                  </Link>
                  <Link
                    to="/orders"
                    className="block py-2 text-space-600 hover:text-mars-500"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    My Orders
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout()
                      setIsMenuOpen(false)
                    }}
                    className="block py-2 text-red-600"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="block py-2 text-space-600 hover:text-mars-500"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    className="block py-2 text-mars-500 font-medium"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
