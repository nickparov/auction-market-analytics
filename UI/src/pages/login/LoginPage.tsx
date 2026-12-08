import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import { useState } from 'react'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import Fade from '@mui/material/Fade'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import { GoogleLogin, type CredentialResponse } from '@react-oauth/google'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import brandMark from '../../assets/brand-mark.svg'
import { useAuth } from '../../shared/auth/context/AuthContext'

const benefits = [
  'Upload and process auction dump JSON files',
  'Search the catalog and chart price history',
  'Chat with your team while you work',
] as const

export function LoginPage() {
  const { isAuthenticated, isLoading, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const redirectTo =
    typeof location.state === 'object' &&
    location.state !== null &&
    'from' in location.state &&
    typeof (location.state as { from: unknown }).from === 'string'
      ? (location.state as { from: string }).from
      : '/dashboard'

  if (isLoading) {
    return (
      <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress />
      </Box>
    )
  }

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  async function handleCredential(response: CredentialResponse) {
    if (!response.credential) {
      setError('Google did not return an ID token')
      return
    }

    setIsSubmitting(true)
    setError(null)
    try {
      await login(response.credential)
      navigate(redirectTo, { replace: true })
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : 'Login failed')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Fade in timeout={450}>
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          bgcolor: 'background.default',
          py: 4,
        }}
      >
        <Container maxWidth="md">
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={4}
            sx={{ alignItems: { xs: 'stretch', md: 'center' } }}
          >
            <Box sx={{ flex: 1 }}>
              <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mb: 1 }}>
                <Box
                  component="img"
                  src={brandMark}
                  alt=""
                  sx={{
                    width: 44,
                    height: 44,
                    flexShrink: 0,
                    display: 'block',
                  }}
                />
                <Typography variant="h3" component="h1" sx={{ fontWeight: 700 }}>
                  Auction Market Analytics
                </Typography>
              </Stack>
              <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                Sign in with Google to access chat, batch uploads, and the price dashboard.
              </Typography>

              <Stack spacing={1.5}>
                {benefits.map((benefit) => (
                  <Stack key={benefit} direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
                    <CheckCircleOutlinedIcon color="primary" fontSize="small" sx={{ mt: 0.25 }} />
                    <Typography variant="body2" color="text.secondary">
                      {benefit}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>

            <Box
              sx={{
                flex: 1,
                p: 3,
                border: 1,
                borderColor: 'divider',
                borderRadius: 2,
                bgcolor: 'background.paper',
              }}
            >
              <Typography variant="h5" component="h2" gutterBottom>
                Sign in
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                Use your Google account to continue.
              </Typography>
              {error ? (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {error}
                </Alert>
              ) : null}
              {isSubmitting ? (
                <CircularProgress />
              ) : (
                <GoogleLogin
                  onSuccess={handleCredential}
                  onError={() => setError('Google Sign-In failed')}
                />
              )}
            </Box>
          </Stack>
        </Container>
      </Box>
    </Fade>
  )
}
