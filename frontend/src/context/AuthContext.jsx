import { createContext, useContext, useState } from 'react'
import { useData } from './DataContext'

const SESSION_KEY = 'uniserve.session'
const AuthContext = createContext(null)

// Temporary mock auth: the logged-in user id is kept in the browser.
// Replaced by real JWT login against the NestJS API in Sprint 3.
export function AuthProvider({ children }) {
  const { users, findUser } = useData()
  const [userId, setUserId] = useState(() => {
    try {
      return Number(localStorage.getItem(SESSION_KEY)) || null
    } catch {
      return null
    }
  })

  // The user always comes from the shared store, so profile edits show up everywhere.
  const user = users.find((u) => u.id === userId && u.isActive) || null

  const login = (email, password) => {
    const result = findUser(email, password)
    if (result.ok) {
      setUserId(result.user.id)
      try {
        localStorage.setItem(SESSION_KEY, String(result.user.id))
      } catch {
        // ignore
      }
    }
    return result
  }

  const logout = () => {
    setUserId(null)
    try {
      localStorage.removeItem(SESSION_KEY)
    } catch {
      // ignore
    }
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
