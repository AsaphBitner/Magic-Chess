// The in-game currency (no real money). The name may change: change it here only.
// The starting balance is set by the database (supabase/migrations/…_profiles_and_chessbucks.sql);
// this copy is for display only and must match it.
export const CURRENCY = {
  name: 'ChessBucks',
  startingBalance: 1000,
}

// "1,000 ChessBucks"
export const formatCurrency = (amount) => `${amount.toLocaleString('en-US')} ${CURRENCY.name}`
