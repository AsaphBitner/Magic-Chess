import { formatCurrency } from '../currency'
import { SPELLS } from '../magic/spells'
import './AccountPage.css'

// A player's account page: their ChessBucks balance, their spell card inventory and their details.
//
// `profile` is a row of the database's `profiles` table (see supabase/migrations) plus the
// account's `email`, or a test account (src/store/useAccounts.js), which has fewer details: those
// it doesn't have at all are left out. `inventory` is { spellId: count }.
function AccountPage({ profile, inventory = {}, children }) {
  const born =
    profile.date_of_birth &&
    new Date(`${profile.date_of_birth}T00:00:00`).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  const details = [
    ['Name', profile.name],
    ['Username', profile.username],
    ['Email', profile.email],
    ['Date of birth', profile.date_of_birth === undefined ? undefined : born],
    ['Phone', profile.phone],
    ['Country', profile.country],
  ].filter(([, value]) => value !== undefined)
  const cards = Object.entries(inventory)
    .filter(([, count]) => count > 0)
    .sort(([a], [b]) => (SPELLS[a]?.name ?? a).localeCompare(SPELLS[b]?.name ?? b))
  const total = cards.reduce((n, [, count]) => n + count, 0)

  return (
    <section className="account-page" aria-labelledby="account-title">
      <h2 id="account-title">{profile.username}</h2>

      <div className="balance" aria-label="Balance">
        <span className="balance-label">Balance</span>
        <span className="balance-amount">{formatCurrency(profile.chessbucks)}</span>
      </div>

      <h3>
        Spell cards <span className="inventory-count">{total}</span>
      </h3>
      {cards.length === 0 ? (
        <p className="not-given">No cards yet. Cards you keep after games against other players appear here.</p>
      ) : (
        <ul className="inventory">
          {cards.map(([spell, count]) => (
            <li key={spell} title={SPELLS[spell]?.summary}>
              <span className="inventory-name">{SPELLS[spell]?.name ?? spell}</span>
              <span className="inventory-power" aria-label={`Power ${SPELLS[spell]?.power}`}>
                {'●'.repeat(SPELLS[spell]?.power ?? 0)}
              </span>
              {count > 1 && <span className="inventory-times">×{count}</span>}
            </li>
          ))}
        </ul>
      )}

      <h3>Details</h3>
      <dl className="details">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || <span className="not-given">Not given</span>}</dd>
          </div>
        ))}
      </dl>

      {children}
    </section>
  )
}

export default AccountPage
