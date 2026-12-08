import ForumIcon from '@mui/icons-material/Forum'
import LoginIcon from '@mui/icons-material/Login'
import ShowChartIcon from '@mui/icons-material/ShowChart'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Fade from '@mui/material/Fade'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link } from 'react-router-dom'
import { useAuth } from '../../shared/auth/context/AuthContext'

const features = [
  {
    icon: <UploadFileIcon color="primary" />,
    title: 'Upload auction dumps',
    body: 'Import auction dump JSON batches and keep your catalog current.',
  },
  {
    icon: <ShowChartIcon color="primary" />,
    title: 'Explore price history',
    body: 'Search items and chart observations across time.',
  },
  {
    icon: <ForumIcon color="primary" />,
    title: 'Chat with your team',
    body: 'Use the built-in chat while you work through listings.',
  },
] as const

export function HomePage() {
  const { isAuthenticated, isLoading } = useAuth()
  const canEnterApp = isAuthenticated && !isLoading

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
        <Container maxWidth="lg">
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={4}
            sx={{ alignItems: { xs: 'stretch', md: 'center' } }}
          >
            <Box sx={{ flex: 1 }}>
              <Typography variant="h2" component="h1" gutterBottom sx={{ fontWeight: 700 }}>
                Auction Market Analytics
              </Typography>
              <Typography variant="h6" color="text.secondary" sx={{ mb: 3, fontWeight: 400 }}>
                Upload auction dumps, track prices, and stay in sync with your team.
              </Typography>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 4 }}>
                {canEnterApp ? (
                  <>
                    <Button
                      variant="contained"
                      size="large"
                      component={Link}
                      to="/dashboard"
                      startIcon={<ShowChartIcon />}
                    >
                      Open dashboard
                    </Button>
                    <Button
                      variant="outlined"
                      size="large"
                      component={Link}
                      to="/chat"
                      startIcon={<ForumIcon />}
                    >
                      Chat
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="contained"
                    size="large"
                    component={Link}
                    to="/login"
                    startIcon={<LoginIcon />}
                  >
                    Sign in
                  </Button>
                )}
              </Stack>

              <Stack spacing={2}>
                {features.map((feature) => (
                  <Stack key={feature.title} direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
                    <Box sx={{ mt: 0.25 }}>{feature.icon}</Box>
                    <Box>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {feature.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {feature.body}
                      </Typography>
                    </Box>
                  </Stack>
                ))}
              </Stack>
            </Box>
          </Stack>
        </Container>
      </Box>
    </Fade>
  )
}
