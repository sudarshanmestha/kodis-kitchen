import type { ComponentProps, ReactNode } from 'react'
import { inputBox } from './styles'

type TextFieldProps = { id: string; label: string; error: string; hint?: ReactNode } & ComponentProps<'input'>

export function TextField({ id, label, error, hint, className = '', ...input }: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-[19px] font-bold">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-error`}
        className={`${inputBox(Boolean(error))} ${className}`}
        {...input}
      />
      {hint && <p className="mt-1.5">{hint}</p>}
      <FieldError id={id} error={error} />
    </div>
  )
}

function FieldError({ id, error }: { id: string; error: string }) {
  return (
    <p id={`${id}-error`} role="alert" className="mt-1 font-bold text-[#B3261E]">
      {error}
    </p>
  )
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] // prettier-ignore

/** What was typed; '' until filled in. */
export type Birthday = { day: string; month: string }

/** The login PIN: day, then month. Empty until it is a real date. Django makes the real one. */
export function pinFrom({ day, month }: Birthday) {
  const daysInMonth = new Date(2000, Number(month), 0).getDate()
  if (!month || Number(day) < 1 || Number(day) > daysInMonth) return ''
  return day.padStart(2, '0').slice(-2) + month.padStart(2, '0')
}

type BirthdayFieldsProps = {
  /** Start of the input ids: the day input is `<id>-day`. */
  id: string
  /** "Your" or "Customer's" decides the wording. */
  own: boolean
  value: Birthday
  error: string
  onChange: (value: Birthday) => void
}

/** Birthday inputs and the PIN they make. */
export function BirthdayFields({ id, own, value, error, onChange }: BirthdayFieldsProps) {
  return (
    <>
      <fieldset className="min-w-0">
        <legend className="text-[19px] font-bold">{own ? 'Your birthday' : 'Birthday'}</legend>
        <div className="mt-1 grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
          <label>
            Day
            <input
              id={`${id}-day`}
              inputMode="numeric"
              autoComplete="off"
              maxLength={2}
              value={value.day}
              onChange={(event) => onChange({ ...value, day: event.target.value.replace(/\D/g, '') })}
              aria-invalid={Boolean(error)}
              aria-describedby={`${id}-day-error`}
              className={inputBox(Boolean(error))}
            />
          </label>
          <label>
            Month
            <select
              value={value.month}
              onChange={(event) => onChange({ ...value, month: event.target.value })}
              className={`${inputBox(Boolean(error))} !px-3`}
            >
              <option value="">Choose</option>
              {MONTHS.map((name, index) => (
                <option key={name} value={index + 1}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="mt-1.5">Used for the PIN, a WhatsApp wish and 10% off one bill on the day.</p>
        <FieldError id={`${id}-day`} error={error} />
      </fieldset>
      <div>
        <label htmlFor={`${id}-pin`} className="block text-[19px] font-bold">
          {own ? 'Your 4-digit PIN' : '4-digit PIN'}
        </label>
        <input
          id={`${id}-pin`}
          readOnly
          value={pinFrom(value)}
          aria-describedby={`${id}-pin-hint`}
          className={`${inputBox(false)} !bg-ice !text-[28px] !font-bold tracking-[0.3em]`}
        />
        <p id={`${id}-pin-hint`} className="mt-1.5">
          Made from {own ? 'your' : 'the'} birthday: day, then month. 5 June is 0506.
          {own && ' You log in with it.'}
        </p>
      </div>
    </>
  )
}
