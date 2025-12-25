import { Link } from 'react-router-dom'
import { HomeIcon, MagnifyingGlassIcon, ArrowLeftIcon } from '@heroicons/react/24/outline'

export function NotFoundPage() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="text-center">
        {/* 404 Graphic */}
        <div className="relative mb-8">
          <div className="text-[12rem] md:text-[16rem] font-display font-bold text-space-100 leading-none">
            404
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-32 h-32 md:w-40 md:h-40 rounded-full bg-gradient-mars flex items-center justify-center animate-pulse-slow">
              <span className="text-4xl md:text-5xl">🚀</span>
            </div>
          </div>
        </div>

        {/* Text */}
        <h1 className="text-3xl md:text-4xl font-display font-bold text-space-900 mb-4">
          Lost in Space
        </h1>
        <p className="text-lg text-space-500 max-w-md mx-auto mb-8">
          Oops! The page you're looking for seems to have drifted off into the cosmos. 
          Let's get you back on track.
        </p>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/" className="btn-primary btn-lg">
            <HomeIcon className="w-5 h-5 mr-2" />
            Back to Home
          </Link>
          <Link to="/products" className="btn-secondary btn-lg">
            <MagnifyingGlassIcon className="w-5 h-5 mr-2" />
            Browse Products
          </Link>
        </div>

        {/* Go Back */}
        <button
          onClick={() => window.history.back()}
          className="mt-8 inline-flex items-center text-space-500 hover:text-mars-500 transition"
        >
          <ArrowLeftIcon className="w-4 h-4 mr-2" />
          Go back to previous page
        </button>
      </div>
    </div>
  )
}
