// Class lists for the navy pages: payment, login, account and staff.

export const panel = 'rounded-[22px] px-[34px] py-[30px] phone:rounded-[18px] phone:p-5'

export const panelTitle =
  'font-display text-[30px] font-bold leading-[1.15] phone:text-[23px] phone:leading-[1.15]'

const buttonBase =
  'flex min-h-16 w-full items-center justify-center rounded-[34px] px-6 py-2.5 text-center font-display text-[23px] font-bold leading-[1.15] transition-transform duration-150 ease-[ease] hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-sky disabled:translate-y-0 disabled:opacity-60 phone:min-h-[60px] phone:text-[21px] phone:leading-[1.15]'

export const button = {
  green: `${buttonBase} bg-leaf text-white`,
  yellow: `${buttonBase} bg-sun text-ink`,
  white: `${buttonBase} bg-white text-ink`,
  pale: `${buttonBase} bg-ice text-ink`,
  red: `${buttonBase} bg-[#B3261E] text-white`,
}

export const textLink =
  'inline-flex min-h-11 items-center self-start text-left font-bold underline focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-[3px] focus-visible:outline-sky'

export const note = 'rounded-[14px] bg-ice px-4 py-3'

/** One label and value line in a list. */
export const row = 'flex justify-between gap-4 border-t border-ink/20 py-3.5'

export const inputBox = (invalid: boolean) =>
  `mt-1.5 block min-h-[58px] w-full rounded-[14px] border-2 bg-white px-[18px] py-2 text-xl font-medium text-ink focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-sky ${
    invalid ? 'border-[#B3261E]' : 'border-[#4A6A8C]'
  }`
