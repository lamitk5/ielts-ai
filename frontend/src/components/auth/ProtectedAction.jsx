import { useOptionalAuth } from '../../features/auth/AuthProvider'
import { AUTH_PAUSED } from '../../features/auth/authConfig'

export function ProtectedAction({ children, fallback = null, onUnauthorized }) {
  const auth = useOptionalAuth()

  if (auth?.isAuthenticated || AUTH_PAUSED) {
    return typeof children === 'function' ? children() : children
  }

  if (onUnauthorized && typeof onUnauthorized === 'function') {
    onUnauthorized()
  }

  return fallback
}

export default ProtectedAction
