# Database Schema

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "places"
    SERVICES ||--o{ BOOKINGS : "is booked in"

    USERS {
        int id PK
        string email UK
        string full_name
        string hashed_password
        enum role "CUSTOMER | ADMIN"
        bool is_active
        timestamptz created_at
        timestamptz updated_at
    }
    SERVICES {
        int id PK
        string name
        text description
        string category
        numeric price "CHECK >= 0"
        int duration_minutes "CHECK > 0"
        bool is_active
        timestamptz created_at
        timestamptz updated_at
    }
    BOOKINGS {
        int id PK
        int customer_id FK
        int service_id FK
        timestamptz scheduled_at
        enum status
        string contact_phone
        string address
        text notes
        numeric price_at_booking
        timestamptz cancelled_at
        timestamptz created_at
        timestamptz updated_at
    }
```

- A user has many bookings; a service has many bookings; each booking belongs to exactly one of each.
- Foreign keys use `ON DELETE RESTRICT` to protect booking history.
- `price_at_booking` keeps the price the customer agreed to, even if the service price changes later.