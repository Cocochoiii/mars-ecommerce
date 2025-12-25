import { useQuery } from '@apollo/client'
import { Link } from 'react-router-dom'
import { ArrowRightIcon, TruckIcon, ShieldCheckIcon, CreditCardIcon, ChatBubbleLeftRightIcon, StarIcon } from '@heroicons/react/24/outline'
import { StarIcon as StarSolid } from '@heroicons/react/24/solid'
import { FEATURED_PRODUCTS_QUERY, CATEGORIES_QUERY } from '../services/queries'
import { ProductCard } from '../components/common/ProductCard'
import { ProductGridSkeleton, LoadingPage } from '../components/common/Loading'
import type { Product, Category } from '../types'

// Mars brand colors and featured brands
const marsBrands = [
  { name: 'SNICKERS®', color: 'bg-amber-700', tagline: 'You\'re not you when you\'re hungry' },
  { name: 'M&M\'S®', color: 'bg-red-600', tagline: 'Melts in your mouth, not in your hand' },
  { name: 'TWIX®', color: 'bg-amber-500', tagline: 'Two for me, none for you' },
  { name: 'SKITTLES®', color: 'bg-red-500', tagline: 'Taste the Rainbow' },
  { name: 'MILKY WAY®', color: 'bg-blue-900', tagline: 'Comfort in every bar' },
  { name: 'DOVE®', color: 'bg-amber-900', tagline: 'Silky smooth chocolate' },
]

export function HomePage() {
  const { data: featuredData, loading: featuredLoading, error: featuredError } = useQuery(FEATURED_PRODUCTS_QUERY, {
    variables: { limit: 8 },
  })

  const { data: categoriesData, loading: categoriesLoading, error: categoriesError } = useQuery(CATEGORIES_QUERY, {
    variables: { pagination: { limit: 6 } },
  })

  if (featuredError) console.error('Featured Error:', featuredError)
  if (categoriesError) console.error('Categories Error:', categoriesError)

  const featuredProducts: Product[] = featuredData?.featuredProducts || []
  const categories: Category[] = categoriesData?.categories?.edges || []

  if (featuredLoading && categoriesLoading) {
    return <LoadingPage />
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-amber-900 via-orange-800 to-red-900 text-white overflow-hidden">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-20 left-20 w-72 h-72 bg-yellow-400 rounded-full filter blur-3xl animate-pulse-slow" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-red-500 rounded-full filter blur-3xl animate-pulse-slow" />
          <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-orange-400 rounded-full filter blur-3xl animate-pulse-slow" />
        </div>

        <div className="container-custom relative z-10 py-20 lg:py-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full text-sm mb-6">
                <StarSolid className="w-4 h-4 text-yellow-400" />
                <span>Official Mars® Snacking Store</span>
              </div>
              
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-bold mb-6">
                World's Favorite
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-yellow-300 via-orange-300 to-red-300">
                  Snacks & Treats
                </span>
              </h1>
              
              <p className="text-lg md:text-xl text-white/80 mb-8 max-w-xl mx-auto lg:mx-0">
                From SNICKERS® to M&M'S®, TWIX® to SKITTLES® - discover over 50 iconic Mars brands loved by millions worldwide since 1911.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                <Link to="/products" className="btn-primary bg-white text-orange-600 hover:bg-orange-50 px-8 py-4 text-lg">
                  Shop All Products
                  <ArrowRightIcon className="w-5 h-5 ml-2" />
                </Link>
                <Link to="/category/chocolate-bars" className="btn-outline border-white text-white hover:bg-white/10 px-8 py-4 text-lg">
                  Explore Chocolate
                </Link>
              </div>

              {/* Trust badges */}
              <div className="flex items-center justify-center lg:justify-start gap-6 mt-8 text-sm text-white/70">
                <div className="flex items-center gap-2">
                  <TruckIcon className="w-5 h-5" />
                  <span>Free Shipping $35+</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheckIcon className="w-5 h-5" />
                  <span>100% Authentic</span>
                </div>
              </div>
            </div>

            {/* Hero Image / Brand Showcase */}
            <div className="hidden lg:block">
              <div className="relative">
                <div className="grid grid-cols-3 gap-4">
                  {marsBrands.map((brand, index) => (
                    <div
                      key={brand.name}
                      className={`${brand.color} rounded-2xl p-4 text-center transform hover:scale-105 transition-transform duration-300 ${
                        index % 2 === 0 ? 'translate-y-4' : ''
                      }`}
                    >
                      <div className="font-bold text-lg mb-1">{brand.name}</div>
                      <div className="text-xs text-white/80 line-clamp-2">{brand.tagline}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Wave decoration */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg className="w-full h-16 fill-white" viewBox="0 0 1200 120" preserveAspectRatio="none">
            <path d="M321.39,56.44c58-10.79,114.16-30.13,172-41.86,82.39-16.72,168.19-17.73,250.45-.39C823.78,31,906.67,72,985.66,92.83c70.05,18.48,146.53,26.09,214.34,3V120H0V95.8C57.1,118.92,156.63,69.08,321.39,56.44Z"></path>
          </svg>
        </div>
      </section>

      {/* Features Bar */}
      <section className="bg-white py-8 border-b border-space-100">
        <div className="container-custom">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { icon: TruckIcon, title: 'Free Shipping', desc: 'Orders over $35' },
              { icon: ShieldCheckIcon, title: '100% Authentic', desc: 'Official Mars Products' },
              { icon: CreditCardIcon, title: 'Secure Payment', desc: 'SSL Encrypted' },
              { icon: ChatBubbleLeftRightIcon, title: '24/7 Support', desc: 'Always here to help' },
            ].map((feature) => (
              <div key={feature.title} className="flex items-center gap-3 justify-center md:justify-start">
                <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
                  <feature.icon className="w-6 h-6 text-orange-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-space-900">{feature.title}</h3>
                  <p className="text-sm text-space-500">{feature.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-space-50">
        <div className="container-custom">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-space-900 mb-4">
              Shop by Category
            </h2>
            <p className="text-space-500 max-w-2xl mx-auto">
              From chocolate bars to fruity candies, gum to savory snacks - find your favorite Mars treats
            </p>
          </div>

          {categoriesLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="aspect-square skeleton rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  to={`/category/${category.slug}`}
                  className="group relative aspect-square rounded-2xl overflow-hidden bg-gradient-to-br from-orange-500 to-red-600 hover:shadow-xl transition-all duration-300"
                >
                  {category.image && (
                    <img
                      src={category.image}
                      alt={category.name}
                      className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-40 group-hover:scale-110 transition-all duration-500"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute inset-0 flex flex-col items-center justify-end p-4 text-white">
                    <h3 className="font-bold text-lg text-center group-hover:translate-y-[-4px] transition-transform">
                      {category.name}
                    </h3>
                    <p className="text-sm text-white/80 opacity-0 group-hover:opacity-100 transition-opacity">
                      {category.productCount || 0} products
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-16 bg-white">
        <div className="container-custom">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="text-3xl md:text-4xl font-display font-bold text-space-900 mb-2">
                Featured Products
              </h2>
              <p className="text-space-500">Our most popular Mars treats</p>
            </div>
            <Link
              to="/products"
              className="hidden md:flex items-center gap-2 text-orange-600 font-medium hover:text-orange-700"
            >
              View All
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </div>

          {featuredLoading ? (
            <ProductGridSkeleton count={8} />
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          <div className="mt-8 text-center md:hidden">
            <Link to="/products" className="btn-primary">
              View All Products
              <ArrowRightIcon className="w-4 h-4 ml-2" />
            </Link>
          </div>
        </div>
      </section>

      {/* Brand Showcase */}
      <section className="py-16 bg-gradient-to-r from-amber-50 to-orange-50">
        <div className="container-custom">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-space-900 mb-4">
              Iconic Mars Brands
            </h2>
            <p className="text-space-500">Loved by millions worldwide for over 100 years</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {[
              { name: 'SNICKERS®', year: '1930', color: 'from-amber-700 to-amber-900' },
              { name: 'M&M\'S®', year: '1941', color: 'from-red-600 to-red-800' },
              { name: 'TWIX®', year: '1979', color: 'from-amber-500 to-amber-700' },
              { name: 'MILKY WAY®', year: '1923', color: 'from-blue-800 to-blue-950' },
              { name: 'SKITTLES®', year: '1974', color: 'from-red-500 to-pink-600' },
              { name: '3 MUSKETEERS®', year: '1932', color: 'from-gray-700 to-gray-900' },
            ].map((brand) => (
              <Link
                key={brand.name}
                to={`/products?brand=${encodeURIComponent(brand.name)}`}
                className={`bg-gradient-to-br ${brand.color} rounded-2xl p-6 text-white text-center hover:shadow-lg hover:scale-105 transition-all duration-300`}
              >
                <div className="font-bold text-lg mb-1">{brand.name}</div>
                <div className="text-sm text-white/70">Since {brand.year}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Promotional Banner */}
      <section className="py-16 bg-gradient-to-r from-orange-600 via-red-600 to-pink-600 text-white">
        <div className="container-custom">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full text-sm mb-6">
              <StarSolid className="w-4 h-4 text-yellow-300" />
              <span>Limited Time Offer</span>
            </div>
            
            <h2 className="text-3xl md:text-5xl font-display font-bold mb-4">
              20% Off Your First Order
            </h2>
            <p className="text-lg text-white/90 mb-8">
              Sign up for our newsletter and get 20% off your first purchase. Plus, get exclusive access to new products and special offers!
            </p>
            
            <form className="flex flex-col sm:flex-row gap-4 max-w-md mx-auto">
              <input
                type="email"
                placeholder="Enter your email"
                className="flex-1 px-6 py-4 rounded-xl text-space-900 placeholder:text-space-400 focus:outline-none focus:ring-2 focus:ring-white"
              />
              <button type="submit" className="bg-white text-orange-600 px-8 py-4 rounded-xl font-semibold hover:bg-orange-50 transition-colors">
                Subscribe
              </button>
            </form>
            
            <p className="text-sm text-white/70 mt-4">
              By subscribing, you agree to our Privacy Policy and Terms of Service.
            </p>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 bg-white">
        <div className="container-custom">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-display font-bold text-space-900 mb-4">
              What Our Customers Say
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                name: 'Sarah M.',
                location: 'New York, USA',
                rating: 5,
                text: 'Best place to buy Mars products! Fast shipping and everything arrives fresh. My kids love the variety packs!',
              },
              {
                name: 'James L.',
                location: 'London, UK',
                rating: 5,
                text: 'Finally found a reliable source for my favorite American candy. The M&M\'s and Snickers taste just like they should!',
              },
              {
                name: 'Emily C.',
                location: 'Sydney, Australia',
                rating: 5,
                text: 'Great customer service and amazing selection. The gift sets are perfect for special occasions!',
              },
            ].map((review, index) => (
              <div key={index} className="bg-space-50 rounded-2xl p-6">
                <div className="flex items-center gap-1 mb-4">
                  {Array.from({ length: review.rating }).map((_, i) => (
                    <StarSolid key={i} className="w-5 h-5 text-yellow-400" />
                  ))}
                </div>
                <p className="text-space-700 mb-4">"{review.text}"</p>
                <div>
                  <div className="font-semibold text-space-900">{review.name}</div>
                  <div className="text-sm text-space-500">{review.location}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 bg-space-900 text-white">
        <div className="container-custom text-center">
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
            Ready to Satisfy Your Cravings?
          </h2>
          <p className="text-space-300 mb-8 max-w-2xl mx-auto">
            Browse our complete selection of Mars products and find your new favorite treat today.
          </p>
          <Link to="/products" className="btn-primary bg-orange-500 hover:bg-orange-600 px-8 py-4 text-lg">
            Shop Now
            <ArrowRightIcon className="w-5 h-5 ml-2" />
          </Link>
        </div>
      </section>
    </div>
  )
}
