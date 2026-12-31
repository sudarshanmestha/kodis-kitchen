'use client'

import { useState } from 'react'
import { spacedPhone } from '@/lib/format'
import { requestJson } from '@/lib/wallet-client'
import { button, panel, panelTitle } from '../panel/styles'
import { LoginForm } from './LoginForm'

type Props = { remembered: { name: string; phone: string } | null }

/** Someone who logged in on this phone before only taps a button. Others type their PIN. */
export function LoginBox({ remembered }: Props) {
  const [showForm, setShowForm] = useState(!remembered)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (showForm || !remembered) return <LoginForm />

  async function run(action: 'continue' | 'forget', done: () => void) {
    setError('')
    setBusy(true)
    try {
      await requestJson(`/api/account/${action}`, {})
      done()
    } catch (caught) {
      setError((caught as Error).message)
      setBusy(false)
    }
  }

  return (
    <section className={`flex flex-col gap-3.5 bg-white text-ink ${panel}`}>
      <h2 className={`[overflow-wrap:anywhere] ${panelTitle}`}>Welcome back, {remembered.name}</h2>
      <p className="text-xl">{spacedPhone(remembered.phone)}</p>
      <button
        type="button"
        disabled={busy}
        onClick={() => run('continue', () => location.assign('/account'))}
        className={`[overflow-wrap:anywhere] ${button.green}`}
      >
        Log in as {remembered.name}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => run('forget', () => setShowForm(true))}
        className={button.pale}
      >
        Use another number
      </button>
      {error && (
        <p role="alert" className="font-bold text-[#B3261E]">
          {error}
        </p>
      )}
    </section>
  )
}
