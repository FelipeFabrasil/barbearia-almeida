import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { AuthResponse } from './api'

const STORAGE_KEY = 'barbearia-almeida-auth'

type AuthState = AuthResponse | null

type AuthContextValue = {
  auth: AuthState
  setAuth: (value: AuthState) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

function readStoredAuth(): AuthState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as AuthResponse
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuthState] = useState<AuthState>(() => readStoredAuth())

  const value = useMemo<AuthContextValue>(
    () => ({
      auth,
      setAuth: (next) => {
        setAuthState(next)
        if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
        else localStorage.removeItem(STORAGE_KEY)
      },
      logout: () => {
        setAuthState(null)
        localStorage.removeItem(STORAGE_KEY)
      },
    }),
    [auth],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth fora do AuthProvider')
  return ctx
}
