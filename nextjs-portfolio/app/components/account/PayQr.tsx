'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { spacedPhone } from '@/lib/format'
import { requestJson } from '@/lib/wallet-client'
import type { AccountCode } from '@/lib/wallet-types'
import { panel, panelTitle } from '../panel/styles'
import { QrCode } from '../wallet/QrCode'

/** Django accepts a code for at least 30 seconds, so the one on screen always works. */
const REFRESH_MS = 5000

/** The QR code staff scan. It also reloads the page's balance after a bill. */
export function PayQr({ phone, shownBalance }: { phone: string; shownBalance: number }) {
  const router = useRouter()
  const [latest, setLatest] = useState<AccountCode | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let stopped = false
    let timer: ReturnType<typeof setTimeout>

    async function refresh() {
      clearTimeout(timer)
      try {
        const next = await requestJson<AccountCode>('/api/account/code')
        if (stopped) return
        setLatest(next)
        setFailed(false)
      } catch {
        if (stopped) return
        // An old code would not scan, so it is hidden.
        setLatest(null)
        setFailed(true)
      }
      clearTimeout(timer)
      // A hidden page stops here and starts again from onVisible.
      if (!document.hidden) timer = setTimeout(refresh, REFRESH_MS)
    }

    const onVisible = () => {
      if (!document.hidden) refresh()
    }
    refresh()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  const balance = latest?.balance
  useEffect(() => {
    if (balance !== undefined && balance !== shownBalance) router.refresh()
  }, [balance, shownBalance, router])

  return (
    <section
      className={`grid grid-cols-[240px_minmax(0,1fr)] items-center gap-6 bg-white phone:grid-cols-1 phone:gap-2 phone:text-center ${panel}`}
    >
      {latest ? (
        <QrCode text={latest.code} className="w-full phone:mx-auto phone:max-w-[270px]" />
      ) : (
        <p
          role="status"
          className="flex aspect-square w-full items-center justify-center rounded-[14px] bg-ice p-5 text-center text-xl phone:mx-auto phone:max-w-[270px]"
        >
          {failed ? 'Your QR is not loading. Tell our staff your number instead.' : 'Loading your QR...'}
        </p>
      )}
      <div>
        <h2 className={panelTitle}>Show this QR to pay</h2>
        <p className="mt-2 text-xl">Our staff scan it and take the bill from your balance.</p>
        <p className="mt-2 text-xl">
          No QR? Tell them your WhatsApp number:{' '}
          <strong className="whitespace-nowrap">{spacedPhone(phone)}</strong>
        </p>
      </div>
    </section>
  )
}
