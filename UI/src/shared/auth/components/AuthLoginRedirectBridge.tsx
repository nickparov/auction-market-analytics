import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { setLoginRedirect } from '../navigation/loginRedirect'

// Bridges react-router navigate into the module-level unauthorized handler.
export function AuthLoginRedirectBridge() {
  const navigate = useNavigate()

  useEffect(() => {
    setLoginRedirect((fromPath) => {
      navigate('/login', { replace: true, state: { from: fromPath } })
    })
    return () => {
      setLoginRedirect(null)
    }
  }, [navigate])

  return null
}
