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

/** The page of a customer who logged in with their number and PIN. */
export type AccountPage = {
  name: string
  phone: string
  subscription: AccountPlan | null
  /** Newest first. */
  history: HistoryRow[]
}

/** `code` is the text inside the QR code. It works for at least 30 seconds. */
export type AccountCode = { code: string; balance: number }

/** `total` is the balance plus everything spent on this plan. */
export type AccountPlan = PlanDetails & { total: number }

export type HistoryRow = { id: string; on: string; amount: number } & (
  | {
      type: 'bill'
      discount: number
      balanceAfter: number
      cancelled: boolean
      usedBy: string
    }
  /** `paid` is only known for plans bought online. */
  | { type: 'plan'; plan: string; paid: number | null }
)

type NoPlan = { plan: null; endsOn: null; useBy: null; active: false; balance: 0; ticket: null }

export type FoundCustomer = {
  name: string
  phone: string
  hasPin: boolean
  /** 10% off one bill today. */
  birthdayDiscount: boolean
  foundBy: 'code' | 'phone'
  /** `ticket` allows one bill, within five minutes. */
} & ((PlanDetails & { ticket: string }) | NoPlan)

export type SavedPin = { phone: string; pin: string }

export type Birthdays = {
  /** Today, YYYY-MM-DD */
  date: string
  today: { id: number; name: string; phone: string; wished: boolean }[]
  /** The next seven days. */
  next: { id: number; name: string; on: string }[]
}

export type PaidBill = {
  id: number
  name: string
  amount: number
  balance: number
  at: string
  usedBy: string
  /** The subscriber's number, to tell them about this bill. */
  notifyPhone: string
}
