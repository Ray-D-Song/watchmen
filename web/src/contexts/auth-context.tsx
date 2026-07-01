import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { authService } from '@/services/auth'
import { Errors } from '@/utils/error'

export interface User {
  id: number
  username: string
  realname: string
  email: string
  role: string
  isAdmin: boolean
}

interface AuthState {
  user: User | null
  loading: boolean
  error: string | null
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  error: string | null
  isAuthenticated: boolean
  login: (credentials: { username: string; password: string }) => Promise<unknown>
  register: (credentials: { username: string; password: string }) => Promise<unknown>
  logout: () => Promise<void>
  clearError: () => void
  getCurrentUser: () => Promise<void>
  hasRole: (role: string) => boolean
  hasAnyRole: (roles: string[]) => boolean
  hasPermission: (permission: string) => boolean
  hasAllPermissions: (permissions: string[]) => boolean
  hasAnyPermission: (permissions: string[]) => boolean
  isAdmin: () => boolean
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  })
  const isFetchingUser = useRef(false)

  const getCurrentUser = useCallback(async () => {
    if (isFetchingUser.current) return

    try {
      isFetchingUser.current = true
      setAuthState(prev => ({ ...prev, loading: true, error: null }))
      const res = await authService.getCurrentUser()
      if (res) {
        setAuthState({ user: res as User, loading: false, error: null })
      } else {
        setAuthState({ user: null, loading: false, error: null })
      }
    } catch (error) {
      console.error('Failed to get current user:', error)
      if (error instanceof Errors.Unauthorized) {
        setAuthState({ user: null, loading: false, error: null })
        return
      }
      setAuthState({
        user: null,
        loading: false,
        error: error instanceof Error ? error.message : 'Authentication failed',
      })
    } finally {
      isFetchingUser.current = false
    }
  }, [])

  useEffect(() => {
    void getCurrentUser()
  }, [getCurrentUser])

  const login = useCallback(async (credentials: { username: string; password: string }) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }))
      const response = await authService.login(credentials)
      if (!response) return response
      setAuthState({ user: response as User, loading: false, error: null })
      return response
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Login failed'
      setAuthState({ user: null, loading: false, error: errorMessage })
      throw error
    }
  }, [])

  const register = useCallback(async (credentials: { username: string; password: string }) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }))
      const response = await authService.register(credentials)
      if (!response) return response
      setAuthState({ user: response as User, loading: false, error: null })
      return response
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Registration failed'
      setAuthState({ user: null, loading: false, error: errorMessage })
      throw error
    }
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } catch (error) {
      console.error('Logout API call failed:', error)
    } finally {
      setAuthState({ user: null, loading: false, error: null })
    }
  }, [])

  const clearError = useCallback(() => {
    setAuthState(prev => ({ ...prev, error: null }))
  }, [])

  const hasRole = useCallback((role: string) => authState.user?.role === role, [authState.user])
  const hasAnyRole = useCallback(
    (roles: string[]) => (authState.user?.role ? roles.includes(authState.user.role) : false),
    [authState.user],
  )
  const hasPermission = useCallback(
    (_permission: string) => authState.user?.isAdmin ?? false,
    [authState.user],
  )
  const hasAllPermissions = useCallback(
    (permissions: string[]) => permissions.every(permission => hasPermission(permission)),
    [hasPermission],
  )
  const hasAnyPermission = useCallback(
    (permissions: string[]) => permissions.some(permission => hasPermission(permission)),
    [hasPermission],
  )
  const isAdmin = useCallback(() => authState.user?.isAdmin ?? false, [authState.user])

  const value: AuthContextValue = {
    user: authState.user,
    loading: authState.loading,
    error: authState.error,
    isAuthenticated: !!authState.user,
    login,
    register,
    logout,
    clearError,
    getCurrentUser,
    hasRole,
    hasAnyRole,
    hasPermission,
    hasAllPermissions,
    hasAnyPermission,
    isAdmin,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
