import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { CURRENCY } from '../currency'

// TEMPORARY: test accounts kept in this browser, so the account page, card inventories and game
// rewards can be tried before sign-in exists. Real accounts will live in Supabase, where players
// can't change their own balance or inventory (see supabase/migrations); these can't be trusted.
//
// An account: { id, username, name, country, chessbucks, inventory: { spellId: count },
//               history: [{ at, amount, reason, balanceAfter }], lastPaidDraw: 'YYYY-MM-DD' | undefined }

// Today's date in this browser's time zone, for the once-a-day limit on Pay to Draw.
export const today = () => new Date().toLocaleDateString('en-CA')

const ledger = (account, amount, reason) => ({
  ...account,
  chessbucks: account.chessbucks + amount,
  history: [...account.history, { at: new Date().toISOString(), amount, reason, balanceAfter: account.chessbucks + amount }],
})

export const useAccounts = create(
  persist(
    (set, get) => {
      const update = (id, change) =>
        set((s) => ({ accounts: s.accounts.map((a) => (a.id === id ? change(a) : a)) }))

      return {
        accounts: [],

        byId: (id) => get().accounts.find((a) => a.id === id) ?? null,

        // Returns the new account, or throws if the username is taken or invalid.
        createAccount: ({ username, name, country }) => {
          const clean = username.trim()
          if (!/^[A-Za-z0-9_]{3,20}$/.test(clean)) {
            throw new Error('Usernames are 3–20 letters, digits or underscores.')
          }
          if (get().accounts.some((a) => a.username.toLowerCase() === clean.toLowerCase())) {
            throw new Error('That username is taken.')
          }
          const account = ledger(
            {
              id: crypto.randomUUID(),
              username: clean,
              name: name.trim() || clean,
              country: country.trim().toUpperCase() || null,
              chessbucks: 0,
              inventory: {},
              history: [],
            },
            CURRENCY.startingBalance,
            'welcome'
          )
          set((s) => ({ accounts: [...s.accounts, account] }))
          return account
        },

        deleteAccount: (id) => set((s) => ({ accounts: s.accounts.filter((a) => a.id !== id) })),

        addCards: (id, spells) =>
          update(id, (a) => {
            const inventory = { ...a.inventory }
            for (const spell of spells) inventory[spell] = (inventory[spell] ?? 0) + 1
            return { ...a, inventory }
          }),

        // Takes cards out of the inventory (when a game starts with them). Returns false, and
        // takes nothing, if the account doesn't hold them all.
        takeCards: (id, spells) => {
          const account = get().byId(id)
          if (!account) return false
          const inventory = { ...account.inventory }
          for (const spell of spells) {
            if (!inventory[spell]) return false
            inventory[spell] -= 1
            if (!inventory[spell]) delete inventory[spell]
          }
          update(id, (a) => ({ ...a, inventory }))
          return true
        },

        markPaidDraw: (id) => update(id, (a) => ({ ...a, lastPaidDraw: today() })),

        addChessbucks: (id, amount, reason) => {
          if (amount) update(id, (a) => ledger(a, amount, reason))
        },
      }
    },
    { name: 'magic-chess-test-accounts', version: 1 }
  )
)

// The player object a test account plays as.
export const accountPlayer = (account) => ({
  type: 'user',
  name: account.username,
  country: account.country ?? undefined,
  accountId: account.id,
})

// Spell ids in an inventory, one entry per card, in a stable order.
export const inventoryList = (inventory) =>
  Object.entries(inventory ?? {})
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([spell, count]) => Array(count).fill(spell))
