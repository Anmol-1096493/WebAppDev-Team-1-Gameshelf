import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import * as authApi from '../api/auth'
import { TOKEN_KEY, USER_KEY } from '../api/http'
import type { User } from '../types/User'

type AuthContextValue = {
  user: User | null
  authChecked: boolean
  login: (userName: string, password: string) => Promise<void>
  register: typeof authApi.register
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [authChecked, setAuthChecked] = useState(() => !localStorage.getItem(TOKEN_KEY))

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) return
    let ignore = false
    // Ask the server for the current member instead of trusting an editable cached user.
    authApi.me().then(current => {
      if (ignore) return
      localStorage.setItem(USER_KEY, JSON.stringify(current))
      setUser(current)
    }).catch(() => {
      if (ignore) return
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      setUser(null)
    }).finally(() => { if (!ignore) setAuthChecked(true) })
    return () => { ignore = true }
  }, [])

  async function login(userName: string, password: string) {
    const result = await authApi.login(userName, password)
    localStorage.setItem(TOKEN_KEY, result.token)
    localStorage.setItem(USER_KEY, JSON.stringify(result.user))
    setUser(result.user)
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, authChecked, login, register: authApi.register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
