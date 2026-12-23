import { useState } from 'react'
import { formatCurrency } from '../currency'
import { dealRandomHand } from '../magic/spells'
import { useAccounts } from '../store/useAccounts'
import AccountPage from './AccountPage'
import './TestAccounts.css'

// TEMPORARY, until sign-in exists: a form to make a test account in this browser.
export function CreateAccountForm({ onCreated, onCancel }) {
  const createAccount = useAccounts((s) => s.createAccount)
  const [username, setUsername] = useState('')
  const [name, setName] = useState('')
  const [country, setCountry] = useState('')
  const [error, setError] = useState(null)

  const submit = (e) => {
    e.preventDefault()
    try {
      onCreated(createAccount({ username, name, country }))
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className="create-account" onSubmit={submit}>
      <label>
        Username
        <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus required />
      </label>
      <label>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        Country code <span className="hint">optional, e.g. IL</span>
        <input value={country} onChange={(e) => setCountry(e.target.value)} maxLength={2} />
      </label>
      {error && <p className="form-error">{error}</p>}
      <div className="form-buttons">
        <button type="submit" className="small-button primary">
          Create test account
        </button>
        {onCancel && (
          <button type="button" className="small-button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

// TEMPORARY: the test accounts in this browser, and the account page of the one picked.
function TestAccounts({ onClose }) {
  const accounts = useAccounts((s) => s.accounts)
  const addCards = useAccounts((s) => s.addCards)
  const deleteAccount = useAccounts((s) => s.deleteAccount)
  const [openId, setOpenId] = useState(null)
  const [creating, setCreating] = useState(false)
  const open = accounts.find((a) => a.id === openId)

  return (
    <div className="test-accounts">
      <div className="past-header">
        <h2>{open ? 'Account' : 'Accounts'}</h2>
        {open && (
          <button type="button" className="big-button" onClick={() => setOpenId(null)}>
            All accounts
          </button>
        )}
        <button type="button" className="big-button" onClick={onClose}>
          Back to the board
        </button>
      </div>
      <p className="test-note">
        These are test accounts, saved in this browser only, so you can try account pages, card
        inventories and rewards before sign-in exists. They'll be replaced by real accounts.
      </p>

      {open ? (
        <AccountPage profile={open} inventory={open.inventory}>
          <h3>Testing</h3>
          <div className="form-buttons">
            <button type="button" className="small-button" onClick={() => addCards(open.id, dealRandomHand(3))}>
              Add 3 random cards
            </button>
            <button
              type="button"
              className="small-button"
              onClick={() => {
                // eslint-disable-next-line no-alert
                if (window.confirm(`Delete the test account ${open.username}?`)) {
                  deleteAccount(open.id)
                  setOpenId(null)
                }
              }}
            >
              Delete account
            </button>
          </div>
          {open.history.length > 0 && (
            <>
              <h3>Balance history</h3>
              <ul className="balance-history">
                {[...open.history].reverse().map((h, i) => (
                  <li key={i}>
                    <span>{h.reason}</span>
                    <span className={h.amount >= 0 ? 'plus' : 'minus'}>
                      {h.amount >= 0 ? '+' : ''}
                      {h.amount.toLocaleString('en-US')}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </AccountPage>
      ) : (
        <>
          {accounts.length > 0 && (
            <ul className="past-list">
              {accounts.map((a) => (
                <li key={a.id}>
                  <button type="button" onClick={() => setOpenId(a.id)}>
                    <span className="past-player">
                      {a.country && <span className={`fi fi-${a.country.toLowerCase()} flag`} />}
                      {a.username}
                    </span>
                    <span className="past-details">
                      {formatCurrency(a.chessbucks)} ·{' '}
                      {Object.values(a.inventory).reduce((n, c) => n + c, 0)} cards
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {creating ? (
            <CreateAccountForm
              onCreated={(a) => {
                setCreating(false)
                setOpenId(a.id)
              }}
              onCancel={() => setCreating(false)}
            />
          ) : (
            <button type="button" className="big-button" onClick={() => setCreating(true)}>
              New test account
            </button>
          )}
        </>
      )}
    </div>
  )
}

export default TestAccounts
