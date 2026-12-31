import Link from 'next/link'
import { button, note, panel, panelTitle } from '../panel/styles'

/** `added`: the balance is ready. `paid`: staff still have to add it. */
export type Result = 'added' | 'paid' | 'unconfirmed'

/** Shown in place of the form, so nobody pays twice by mistake. */
export function PayResult({ result, paymentId }: { result: Result; paymentId: string }) {
  return (
    <section role="status" className={`flex flex-col gap-3.5 bg-white ${panel}`}>
      {result === 'unconfirmed' ? (
        <>
          <h2 className={panelTitle}>Do not pay again</h2>
          <p>We could not confirm your payment here. Please show our staff this payment ID:</p>
          <p className="font-bold [overflow-wrap:anywhere]">{paymentId}</p>
        </>
      ) : (
        <>
          <h2 className={panelTitle}>Payment received</h2>
          <p>
            {result === 'added'
              ? 'Your plan has begun and your balance is ready to use.'
              : 'Your plan begins once our staff confirm your payment. After that, you can log in to see your balance.'}
          </p>
          <p className={note}>
            Log in with your WhatsApp number and PIN. Your PIN is your birthday: day, then month. 5
            June is 0506. If it does not work, ask our staff for your PIN.
          </p>
          {result === 'added' && (
            <Link href="/login" className={button.green}>
              Log in to see your balance
            </Link>
          )}
        </>
      )}
    </section>
  )
}
