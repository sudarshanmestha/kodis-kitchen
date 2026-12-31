'use client'

import { useState, type FormEvent } from 'react'
import { isMobile } from '@/lib/format'
import { requestJson } from '@/lib/wallet-client'
import { TextField } from '../panel/fields'
import { button, note, panel, textLink } from '../panel/styles'

export function LoginForm() {
  const [phone, setPhone] = useState('')
  const [pin, setPin] = useState('')
  const [errors, setErrors] = useState({ phone: '', pin: '' })
  const [busy, setBusy] = useState(false)
  const [showHelp, setShowHelp] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const found = {
      phone: isMobile(phone) ? '' : 'Enter a 10-digit WhatsApp number.',
      pin: pin.length === 4 ? '' : 'Enter your 4-digit PIN.',
    }
    setErrors(found)
    if (found.phone || found.pin) {
      document.getElementById(found.phone ? 'login-phone' : 'login-pin')?.focus()
      return
    }

    setBusy(true)
    try {
      await requestJson('/api/account/login', { phone, pin })
      location.assign('/account')
    } catch (error) {
      setErrors({ phone: '', pin: (error as Error).message })
      setBusy(false)
    }
  }

  return (
    <section className={`bg-white text-ink ${panel}`}>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3.5">
        <TextField
          id="login-phone"
          label="WhatsApp number"
          error={errors.phone}
          type="tel"
          inputMode="numeric"
          autoComplete="username"
          maxLength={16}
          value={phone}
          onChange={(event) => {
            setPhone(event.target.value)
            setErrors({ ...errors, phone: '' })
          }}
        />
        <TextField
          id="login-pin"
          label="4-digit PIN"
          error={errors.pin}
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          maxLength={4}
          className="!text-[28px] tracking-[0.3em]"
          value={pin}
          onChange={(event) => {
            setPin(event.target.value.replace(/\D/g, ''))
            setErrors({ ...errors, pin: '' })
          }}
        />
        <button type="submit" disabled={busy} className={button.green}>
          {busy ? 'Logging in...' : 'Log in'}
        </button>
      </form>
      <button
        type="button"
        aria-expanded={showHelp}
        onClick={() => setShowHelp(!showHelp)}
        className={`mt-3.5 ${textLink}`}
      >
        No PIN, or forgot it?
      </button>
      {showHelp && (
        <p className={`mt-1.5 ${note}`}>
          Visit Kodi&apos;s Kitchen and tell our staff your WhatsApp number. They will send you a PIN
          by SMS.
        </p>
      )}
    </section>
  )
}
