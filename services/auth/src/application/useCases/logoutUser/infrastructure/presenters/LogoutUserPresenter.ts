// Logout has no response body; route sets 204 after clearing cookies.
export class LogoutUserPresenter {
  present(): void {
    return undefined
  }
}
