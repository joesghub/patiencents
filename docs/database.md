# Database schema

Patiencents stores everything in **Supabase (PostgreSQL)**. Every table carries a
`user_id` and is locked down with **row-level security (RLS)** so each account only
ever sees its own rows — classmates poking at the shared demo never collide.

The diagram below is generated from the migrations in
[`supabase/migrations/`](../supabase/migrations). GitHub renders it automatically.

```mermaid
erDiagram
    users ||--|| profiles : "has one"
    profiles ||--o{ transactions : "owns"
    profiles ||--o{ pot_entries : "owns"
    profiles ||--o{ wishlist_items : "owns"

    users {
        uuid id PK "Supabase auth user"
    }

    profiles {
        uuid id PK "= auth.users.id"
        text display_name
        numeric monthly_income "default 0"
        date next_payday
        timestamptz created_at
    }

    transactions {
        uuid id PK
        uuid user_id FK "-> profiles.id"
        date occurred_on
        text description
        numeric amount
        bucket bucket "bills | essentials | usuals"
        boolean is_income "default false"
        txn_status status "pending | confirmed"
        date settles_on "when a pending row clears"
        timestamptz created_at
    }

    pot_entries {
        uuid id PK
        uuid user_id FK "-> profiles.id"
        numeric amount "pot balance = sum(amount)"
        timestamptz created_at
    }

    wishlist_items {
        uuid id PK
        uuid user_id FK "-> profiles.id"
        text name
        numeric price
        text url
        timestamptz created_at
    }
```

## Enums

| Type         | Values                            | Used by                 |
| ------------ | --------------------------------- | ----------------------- |
| `bucket`     | `bills`, `essentials`, `usuals`   | `transactions.bucket`   |
| `txn_status` | `pending`, `confirmed`            | `transactions.status`   |

## Notes

- **`profiles.id` is also the foreign key to `auth.users`.** A profile row is
  created automatically by a trigger (`handle_new_user`) the moment someone signs
  up, which also seeds starter transactions and wishlist items.
- **`on delete cascade` everywhere.** Delete an auth user and their profile goes;
  delete a profile and all their transactions, pot entries, and wishlist items go
  with it. No orphaned rows.
- **The Patience Pot balance is `sum(pot_entries.amount)`** — the pot is a ledger,
  not a single stored number (see [ADR-0008](adr/0008-patience-pot-floored-monotonic-settled.md)).
- **`settles_on`** drives the "incoming, clears on <date>" forecast; only
  `confirmed` days count toward the pot (ADR-0008).
- Indexes exist on every `user_id` to keep per-user lookups fast.
