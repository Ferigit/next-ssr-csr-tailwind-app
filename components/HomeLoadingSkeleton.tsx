// components/HomeLoadingSkeleton.tsx
export function HomeLoadingSkeleton() {
    return (
      <div className="min-h-screen bg-gray-50 animate-pulse">
        {/* Top Section Skeleton */}
        <section className="bg-gradient-to-r from-blue-600 to-purple-600">
          <div className="container mx-auto px-4 py-12">
            <div className="h-12 bg-white/20 rounded w-2/3 mb-4"></div>
            <div className="h-6 bg-white/20 rounded w-1/2 mb-8"></div>
  
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-white/10 rounded-lg overflow-hidden">
                  <div className="aspect-video bg-white/20"></div>
                  <div className="p-4">
                    <div className="h-4 bg-white/20 rounded mb-2"></div>
                    <div className="h-3 bg-white/20 rounded w-3/4"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
  
        {/* Left Section Skeleton */}
        <section className="container mx-auto px-4 py-12">
          <div className="h-8 bg-gray-200 rounded w-48 mb-6"></div>
  
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="bg-white rounded-lg shadow-md overflow-hidden">
                <div className="aspect-video bg-gray-200"></div>
                <div className="p-4">
                  <div className="h-4 bg-gray-200 rounded mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }