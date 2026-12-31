import { note, panel, panelTitle } from '../panel/styles'

export type Result = 'paid' | 'unconfirmed'

/** Shown in place of the form, so nobody pays twice by mistake. */
export function PayResult({ result, paymentId }: { result: Result; paymentId: string }) {
  return (
    <section
      role="status"
      className={`flex flex-col gap-3.5 bg-white ${panel}`}
    >
      {result === 'paid' ? (
        <>
          <h2 className={panelTitle}>Payment received</h2>
          <p>Your plan begins once our staff confirm your payment.</p>
          <p className={note}>
            After that, log in with your WhatsApp number and PIN to see your balance. Your PIN is
            your birthday: day, then month. 5 June is 0506.
          </p>
        </>
      ) : (
        <>
          <h2 className={panelTitle}>Do not pay again</h2>
          <p>We could not confirm your payment here. Please show our staff this payment ID:</p>
          <p className="font-bold [overflow-wrap:anywhere]">{paymentId}</p>
        </>
      )}
    </section>
  )
}
