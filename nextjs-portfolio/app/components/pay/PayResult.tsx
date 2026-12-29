export type Result = 'paid' | 'unconfirmed'

/** Shown in place of the form, so nobody pays twice by mistake. */
export function PayResult({ result, paymentId }: { result: Result; paymentId: string }) {
  return (
    <section
      role="status"
      className="flex flex-col gap-3.5 rounded-[22px] bg-white px-[34px] py-[30px] phone:rounded-[18px] phone:p-5"
    >
      {result === 'paid' ? (
        <>
          <h2 className="font-display text-[30px] font-bold leading-[1.15] phone:text-[23px]">
            Payment received
          </h2>
          <p>Your plan begins once our staff confirm your payment.</p>
        </>
      ) : (
        <>
          <h2 className="font-display text-[30px] font-bold leading-[1.15] phone:text-[23px]">
            Do not pay again
          </h2>
          <p>We could not confirm your payment here. Please show our staff this payment ID:</p>
          <p className="font-bold [overflow-wrap:anywhere]">{paymentId}</p>
        </>
      )}
    </section>
  )
}
