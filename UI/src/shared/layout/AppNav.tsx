import ForumIcon from '@mui/icons-material/Forum'
import LogoutIcon from '@mui/icons-material/Logout'
import ShowChartIcon from '@mui/icons-material/ShowChart'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import AppBar from '@mui/material/AppBar'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/context/AuthContext'

export function AppNav() {
  const { isAuthenticated, user, logout } = useAuth()
  const navigate = useNavigate()

  if (!isAuthenticated) {
    return null
  }

  async function handleLogout() {
    await logout()
    navigate('/login', { replace: true })
  }

  return (
    <AppBar position="static" color="transparent" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
      <Toolbar sx={{ gap: 2 }}>
        <Typography
          variant="h6"
          component={RouterLink}
          to="/"
          sx={{ textDecoration: 'none', color: 'inherit', flexGrow: 1 }}
        >
          Auction Market Analytics
        </Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <Button component={RouterLink} to="/chat" color="inherit" startIcon={<ForumIcon />}>
            Chat
          </Button>
          <Button component={RouterLink} to="/dashboard" color="inherit" startIcon={<ShowChartIcon />}>
            Dashboard
          </Button>
          <Button
            component={RouterLink}
            to="/dashboard/batch"
            color="inherit"
            startIcon={<UploadFileIcon />}
          >
            Batches
          </Button>
          <Typography variant="body2" color="text.secondary">
            {user?.displayName}
          </Typography>
          <Button color="inherit" startIcon={<LogoutIcon />} onClick={() => void handleLogout()}>
            Logout
          </Button>
        </Stack>
      </Toolbar>
    </AppBar>
  )
}
