import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="bg-space-900 text-white">
      {/* Newsletter */}
      <div className="border-b border-space-800">
        <div className="container-custom py-12">
          <div className="max-w-2xl mx-auto text-center">
            <h3 className="text-2xl font-display font-bold mb-2">
              Join the Mars Universe
            </h3>
            <p className="text-space-400 mb-6">
              Subscribe to get special offers, free giveaways, and exclusive deals.
            </p>
            <form className="flex gap-2 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-4 py-3 rounded-lg bg-space-800 border border-space-700 text-white placeholder:text-space-500 focus:outline-none focus:border-mars-500"
              />
              <button type="submit" className="btn-primary px-6">
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="container-custom py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
          {/* Brand */}
          <div>
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-orange-500 to-red-600 flex items-center justify-center">
                <span className="text-white font-bold text-lg">M</span>
              </div>
              <span className="font-display font-bold text-2xl">MARS</span>
            </Link>
            <p className="text-space-400 mb-4">
              Official Mars® Snacking store. Home of SNICKERS®, M&M'S®, TWIX®, SKITTLES® and more beloved brands since 1911.
            </p>
            <div className="flex gap-4">
              <a href="#" className="text-space-400 hover:text-mars-400 transition">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z"/>
                </svg>
              </a>
              <a href="#" className="text-space-400 hover:text-mars-400 transition">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
              </a>
              <a href="#" className="text-space-400 hover:text-mars-400 transition">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h4 className="font-display font-semibold text-lg mb-4">Shop</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/products" className="text-space-400 hover:text-mars-400 transition">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/category/electronics" className="text-space-400 hover:text-mars-400 transition">
                  Electronics
                </Link>
              </li>
              <li>
                <Link to="/category/clothing" className="text-space-400 hover:text-mars-400 transition">
                  Clothing
                </Link>
              </li>
              <li>
                <Link to="/category/home-garden" className="text-space-400 hover:text-mars-400 transition">
                  Home & Garden
                </Link>
              </li>
              <li>
                <Link to="/products?featured=true" className="text-space-400 hover:text-mars-400 transition">
                  Featured Items
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h4 className="font-display font-semibold text-lg mb-4">Account</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/profile" className="text-space-400 hover:text-mars-400 transition">
                  My Profile
                </Link>
              </li>
              <li>
                <Link to="/orders" className="text-space-400 hover:text-mars-400 transition">
                  Order History
                </Link>
              </li>
              <li>
                <Link to="/cart" className="text-space-400 hover:text-mars-400 transition">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link to="/profile" className="text-space-400 hover:text-mars-400 transition">
                  Wishlist
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-display font-semibold text-lg mb-4">Support</h4>
            <ul className="space-y-2">
              <li>
                <a href="#" className="text-space-400 hover:text-mars-400 transition">
                  Help Center
                </a>
              </li>
              <li>
                <a href="#" className="text-space-400 hover:text-mars-400 transition">
                  Shipping Info
                </a>
              </li>
              <li>
                <a href="#" className="text-space-400 hover:text-mars-400 transition">
                  Returns & Refunds
                </a>
              </li>
              <li>
                <a href="#" className="text-space-400 hover:text-mars-400 transition">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="#" className="text-space-400 hover:text-mars-400 transition">
                  Privacy Policy
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-space-800">
        <div className="container-custom py-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-space-500 text-sm">
            © {new Date().getFullYear()} Mars E-Commerce. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <img src="https://via.placeholder.com/40x25/fff/000?text=VISA" alt="Visa" className="h-6 opacity-60" />
            <img src="https://via.placeholder.com/40x25/fff/000?text=MC" alt="Mastercard" className="h-6 opacity-60" />
            <img src="https://via.placeholder.com/40x25/fff/000?text=AMEX" alt="Amex" className="h-6 opacity-60" />
            <img src="https://via.placeholder.com/40x25/fff/000?text=PP" alt="PayPal" className="h-6 opacity-60" />
          </div>
        </div>
      </div>
    </footer>
  )
}
