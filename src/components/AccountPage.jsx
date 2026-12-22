import { formatCurrency } from '../currency'
import './AccountPage.css'

// A signed-in player's account: their details and ChessBucks balance.
//
// Not shown anywhere yet: it is connected when sign-in exists. `profile` is a row of the
// database's `profiles` table (see supabase/migrations) plus the account's `email`.
function AccountPage({ profile, onClose }) {
  const born = new Date(`${profile.date_of_birth}T00:00:00`).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
  const details = [
    ['Name', profile.name],
    ['Username', profile.username],
    ['Email', profile.email],
    ['Date of birth', born],
    ['Phone', profile.phone],
    ['Country', profile.country],
  ]

  return (
    <section className="account-page" aria-labelledby="account-title">
      <h2 id="account-title">Your account</h2>

      <div className="balance" aria-label="Balance">
        <span className="balance-label">Balance</span>
        <span className="balance-amount">{formatCurrency(profile.chessbucks)}</span>
      </div>

      <dl className="details">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || <span className="not-given">Not given</span>}</dd>
          </div>
        ))}
      </dl>

      {onClose && (
        <button type="button" className="big-button" onClick={onClose}>
          Back to the game
        </button>
      )}
    </section>
  )
}

export default AccountPage
