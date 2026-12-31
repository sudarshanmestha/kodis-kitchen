'use client'

import { requestJson } from '@/lib/wallet-client'
import { headerLink } from '../panel/PanelPage'

export function LogoutButton() {
  return (
    <button
      type="button"
      className={headerLink}
      onClick={async () => {
        try {
          await requestJson('/api/account/logout', {})
          location.assign('/login')
        } catch (error) {
          alert((error as Error).message)
        }
      }}
    >
      Log out
    </button>
  )
}
