
import { ServerApiClient } from '@/lib/api/server';
import { ClientHomeContent } from '@/components/ClientHomeContent';

interface HomePageData {
  top?: any;
  left?: any;
}

export default async function HomePage() {
  const homeData: HomePageData = {};
  let needsSessionManagement = false;
  let needsReauth = false;
  let error: string | null = null;

  // Fetch top section data
  const topResult = await ServerApiClient.fetch('/vodaod/homes/webLanding/1/0/20');

  if (topResult.needsSessionManagement) {
    needsSessionManagement = true;
  } else if (topResult.needsAuth) {
    needsReauth = true;
  } else if (topResult.error) {
    error = topResult.error;
  } else {
    homeData.top = topResult.data;
  }

  // Only fetch left section if top section succeeded
  if (homeData.top) {
    const leftResult = await ServerApiClient.fetch('/vodaod/homes/webLanding/1/0/20'); // Replace with actual left endpoint

    if (leftResult.needsSessionManagement) {
      needsSessionManagement = true;
    } else if (leftResult.needsAuth) {
      needsReauth = true;
    } else if (leftResult.error) {
      console.error('Left section fetch error:', leftResult.error);
      // Don't fail the whole page if left section fails
      homeData.left = null;
    } else {
      homeData.left = leftResult.data;
    }
  }

  // Handle auth/session issues
  if (needsSessionManagement) {
    return <ClientHomeContent needsSessionManagement={true} />;
  }

  if (needsReauth) {
    return <ClientHomeContent needsReauth={true} />;
  }

  if (error && !homeData.top) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">Error loading content: {error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return <ClientHomeContent topData={homeData.top} leftData={homeData.left} />;
}

// Add metadata for SEO
export const metadata = {
  title: 'Home - Video Player App',
  description: 'Watch your favorite videos and discover new content',
};
// app/home/page.tsx (Alternative with parallel fetching)
// import { ServerApiClient } from '@/lib/api/server';
// import { ClientHomeContent } from '@/components/ClientHomeContent';

// export default async function HomePage() {
//     // Fetch both sections in parallel for better performance
//     const results = await ServerApiClient.fetchMultiple({
//         top: '/vodaod/homes/webLanding/1/0/20',
//         left: '/vodaod/homes/webLanding/1/0/20', // Replace with actual left endpoint
//     });

//     const { top: topResult, left: leftResult }: any = results;

//     // Check if any result needs session management
//     const needsSessionManagement =
//         topResult.needsSessionManagement || leftResult.needsSessionManagement;

//     const needsReauth =
//         topResult.needsAuth || leftResult.needsAuth;

//     // Handle auth/session issues
//     if (needsSessionManagement) {
//         return <ClientHomeContent needsSessionManagement={true} />;
//     }

//     if (needsReauth) {
//         return <ClientHomeContent needsReauth={true} />;
//     }

//     // Check for critical errors (top section must succeed)
//     if (topResult.error && !topResult.data) {
//         return (
//             <div className="flex items-center justify-center min-h-screen">
//                 <div className="text-center">
//                     <p className="text-red-600 mb-4">Error loading content: {topResult.error}</p>
//                     {/* <button
//                         onClick={() => window.location.reload()}
//                         className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
//                     >
//                         Retry
//                     </button> */}
//                 </div>
//             </div>
//         );
//     }

//     // Log left section error but don't fail the page
//     if (leftResult.error) {
//         console.error('Left section error:', leftResult.error);
//     }
//     console.log({ topResult })
//     return (
//         <ClientHomeContent
//             topData={topResult.result}
//             leftData={leftResult.data}
//         />
//     );
// }

// export const metadata = {
//     title: 'Home - Video Player App',
//     description: 'Watch your favorite videos and discover new content',
// };