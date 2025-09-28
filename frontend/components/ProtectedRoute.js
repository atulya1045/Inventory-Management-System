import { useEffect } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../contexts/AuthContext'

const publicRoutes = ['/login', '/register', '/forgot-password']

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading) {
      const isPublicRoute = publicRoutes.includes(router.pathname)
      
      if (!isAuthenticated && !isPublicRoute) {
        router.push('/login')
      }
    }
  }, [isAuthenticated, loading, router])

  // Show loading spinner while checking authentication
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // For public routes, always render
  if (publicRoutes.includes(router.pathname)) {
    return children
  }

  // For protected routes, only render if authenticated
  if (isAuthenticated) {
    return children
  }

  // Show nothing while redirecting
  return null
}
