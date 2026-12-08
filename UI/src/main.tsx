import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { CssBaseline } from '@mui/material'
import { ThemeProvider } from '@mui/material/styles'
import { GoogleOAuthProvider } from '@react-oauth/google'
import App from './App.tsx'
import { AuthApiClient } from './application/auth/AuthApiClient'
import { createItemsApiRepository } from './application/items/createItemsApiRepository'
import { ItemsRepositoryProvider } from './application/items/ItemsRepositoryProvider'
import { AuthProvider } from './shared/auth/context/AuthProvider'
import { GOOGLE_CLIENT_ID } from './shared/auth/constants/googleClientId'
import { SocketProvider } from './shared/socket/components/SocketProvider'
import { appTheme } from './shared/theme/appTheme'

const authApiClient = new AuthApiClient()
const itemsRepository = createItemsApiRepository()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider theme={appTheme}>
      <CssBaseline />
      <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
        <BrowserRouter>
          <AuthProvider authApiClient={authApiClient}>
            <ItemsRepositoryProvider repository={itemsRepository}>
              <SocketProvider>
                <App />
              </SocketProvider>
            </ItemsRepositoryProvider>
          </AuthProvider>
        </BrowserRouter>
      </GoogleOAuthProvider>
    </ThemeProvider>
  </StrictMode>,
)
