'use client'

import { useEffect } from 'react'
import { requestJson } from '@/lib/wallet-client'

/** Browsers delete cookies after 400 days, so every visit starts that time again. */
export function KeepLoggedIn() {
  useEffect(() => {
    // Nothing to show if this fails: the next visit tries again.
    requestJson('/api/account/renew', {}).catch(() => {})
  }, [])
  return null
}
