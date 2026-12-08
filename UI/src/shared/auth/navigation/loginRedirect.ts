type LoginRedirect = (fromPath: string) => void

let loginRedirect: LoginRedirect | null = null

export function setLoginRedirect(handler: LoginRedirect | null): void {
  loginRedirect = handler
}

export function redirectToLogin(fromPath = window.location.pathname): void {
  if (loginRedirect) {
    loginRedirect(fromPath)
    return
  }
  window.location.assign('/login')
}
