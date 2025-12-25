import { StarIcon } from '@heroicons/react/24/solid'
import { StarIcon as StarOutlineIcon } from '@heroicons/react/24/outline'
import { cn } from '../../utils/helpers'

interface RatingProps {
  value: number
  max?: number
  size?: 'sm' | 'md' | 'lg'
  showValue?: boolean
  interactive?: boolean
  onChange?: (value: number) => void
}

export function Rating({
  value,
  max = 5,
  size = 'md',
  showValue = false,
  interactive = false,
  onChange,
}: RatingProps) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
  }

  const handleClick = (index: number) => {
    if (interactive && onChange) {
      onChange(index + 1)
    }
  }

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: max }).map((_, index) => {
        const isFilled = index < Math.floor(value)
        const isHalf = !isFilled && index < value

        return (
          <button
            key={index}
            type="button"
            onClick={() => handleClick(index)}
            disabled={!interactive}
            className={cn(
              'relative',
              interactive && 'cursor-pointer hover:scale-110 transition-transform',
              !interactive && 'cursor-default'
            )}
          >
            {isFilled ? (
              <StarIcon className={cn(sizeClasses[size], 'text-yellow-400')} />
            ) : isHalf ? (
              <div className="relative">
                <StarOutlineIcon className={cn(sizeClasses[size], 'text-yellow-400')} />
                <div className="absolute inset-0 overflow-hidden w-1/2">
                  <StarIcon className={cn(sizeClasses[size], 'text-yellow-400')} />
                </div>
              </div>
            ) : (
              <StarOutlineIcon className={cn(sizeClasses[size], 'text-space-300')} />
            )}
          </button>
        )
      })}
      {showValue && (
        <span className="ml-1 text-sm text-space-600 font-medium">
          {value.toFixed(1)}
        </span>
      )}
    </div>
  )
}
