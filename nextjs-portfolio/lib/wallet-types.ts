// JSON shapes shared by the wallet pages and Django (see vercelapp_backend/doc/api.md).

export type PlanDetails = {
  plan: string
  /** YYYY-MM-DD; the plan can still be used on this day. */
  endsOn: string
  /** YYYY-MM-DD; without a bill by this day the plan closes early. Null if it will not. */
  useBy: string | null
  active: boolean
  balance: number
}

export type CustomerPage = {
  name: string
  subscription: PlanDetails | null
  /** Text inside the QR code. Changes every 30 seconds. */
  code: string
  codeSecondsLeft: number
  /** Newest first. */
  recentBills: {
    id: number
    amount: number
    at: string
    today: boolean
    /** Empty when the subscriber used the plan. */
    usedBy: string
  }[]
}

export type ScannedCustomer = PlanDetails & {
  name: string
  foundBy: 'code' | 'phone'
  /** Allows one bill, within five minutes. */
  ticket: string
}

export type PaidBill = {
  name: string
  amount: number
  balance: number
  at: string
  usedBy: string
  /** The subscriber's number, when they should be told about this bill. */
  notifyPhone: string | null
}
