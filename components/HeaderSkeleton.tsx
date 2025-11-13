// components/HeaderSkeleton.tsx
export function HeaderSkeleton() {
    return (
      <header className="bg-white shadow-md sticky top-0 z-40">
        <nav className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16 animate-pulse">
            {/* Logo Skeleton */}
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gray-200 rounded"></div>
              <div className="w-32 h-6 bg-gray-200 rounded"></div>
            </div>
  
            {/* Navigation Items Skeleton */}
            <div className="hidden md:flex items-center space-x-4">
              <div className="w-20 h-8 bg-gray-200 rounded"></div>
              <div className="w-24 h-8 bg-gray-200 rounded"></div>
              <div className="w-20 h-8 bg-gray-200 rounded"></div>
              <div className="w-28 h-8 bg-gray-200 rounded"></div>
            </div>
  
            {/* User Action Skeleton */}
            <div className="hidden md:flex items-center space-x-4">
              <div className="w-24 h-10 bg-gray-200 rounded"></div>
            </div>
  
            {/* Mobile Menu Button */}
            <div className="md:hidden w-10 h-10 bg-gray-200 rounded"></div>
          </div>
        </nav>
      </header>
    );
  }