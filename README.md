# PG & Hostel Management Frontend

## Project Overview

This repository contains the frontend architecture for a professional PG and
hostel management SaaS application. It currently provides the application
foundation plus the Dashboard, Property, Rooms & Beds, Resident, Booking,
Check-in/out and Rent & Billing modules. There are no backend services, database
definitions, or third-party payment integrations.

The application uses JavaScript and a feature-based structure so related UI,
business logic, data access, and validation can grow together without creating
a monolithic frontend.

## Technology Stack

- React.js
- Vite
- JavaScript (ES6+)
- React Router DOM
- Zustand
- Tailwind CSS
- Shadcn UI component conventions with Radix UI primitives
- React Hook Form and Zod
- Lucide React
- Recharts
- Sonner
- date-fns

## Getting Started

```bash
npm install
npm run dev
```

Available scripts:

- `npm run dev` - start the Vite development server
- `npm run build` - create a production build in `dist/`
- `npm run preview` - preview the production build locally

## Demo Roles

Sign in at `/login` with any non-empty email and password to preview a role.
The Property Admin role can access every module. Property Managers get property
operations and finance; Staff get day-to-day operations and an operations-only
dashboard; Residents get their resident portal, personal payments, complaints
and notifications. Residents can use `aarav.jain.1@resident.demo` to preview a
linked sample profile.

Role navigation and route restrictions are frontend demo behavior only. A
production deployment must enforce authentication and permissions in its backend.

Copy `.env.example` to `.env` when environment values are needed. Only variables
prefixed with `VITE_` are exposed to frontend code.

## Dashboard

The dashboard (`/`) lives in `src/features/dashboard/` and runs entirely on local
demo data.

- `data/` generates one dataset relative to the current date. Every statistic,
  chart and table is derived from it.
- `utils/buildDashboardView.js` applies the property and date filters.
- Counts and pending rent are shown as of the end of the selected range.
  "Monthly" figures cover the month of that date, up to that date.
- Today's check-ins and check-outs, upcoming check-outs, agreement expiry and
  notifications ignore the date filter.
- Filter preferences are saved in `localStorage`.

## Property Management

Property routes live under `src/features/properties/` and use six local demo
properties. `/properties` provides summary metrics, a filterable grid/table
directory and pagination. `/properties/add`, `/properties/:propertyId` and
`/properties/:propertyId/edit` provide validated CRUD and complete details.

Property mutations use the persisted Zustand `propertyStore`. Uploaded images and
documents remain in browser `localStorage` and are never sent to a server. Unsafe
deletion is blocked when a property has occupied beds or active residents.

## Rooms & Beds Management

The Rooms & Beds module is available under `/rooms-beds` and is organized inside
`src/features/rooms/`. It uses the existing Step 03 property IDs and owns one
persisted hierarchy of buildings, floors, rooms, beds, demo residents,
allocations and history.

Occupancy is derived from that hierarchy rather than stored as copied totals.
Dependent deletion, duplicate numbers/codes, room capacity, inactive entities
and active allocations are validated in `roomManagementStore.js`. Allocation
changes also apply a +/-1 occupancy delta to the corresponding property.

## Resident Management

Resident profiles live under `src/features/residents/` and use existing Step 03
property and Step 04 room/bed IDs. The persisted resident store owns profiles,
notes, document metadata, activities and resident IDs. Room & Bed remains the
single source of truth for active allocations and derived occupancy.

Residents created through the UI can be enquiries without a bed, reserved on an
eligible bed, or assigned to an available bed. Bed changes and checkouts preserve
all previous allocations and update resident/property status explicitly.

## Booking & Reservation Management

Booking routes are available under `/bookings`, with list, add/edit/details,
calendar and waitlist screens. The booking store persists bookings, reservations,
advance records, activity history and waitlist entries. Active reservations and
bed state are synchronized through Room & Bed; check-in conversion uses Resident
Management as the sole allocation/profile integration.

Reservations are expired when the app loads or booking data is refreshed. This is
frontend-only behavior, not a server-side scheduler.

## Check-in & Check-out Management

Check-in/out operational records live under `src/features/check-in-out/`. The
module persists check-ins, check-outs, inspections, inventory returns, key
records, meter readings and activities. Final workflows delegate allocation,
reservation and resident-status changes to the existing Room & Bed, Booking and
Resident stores, with snapshot rollback if a downstream update fails.

## Rent & Billing Management

Billing routes are available under `/billing` and persist invoices, additional
charges, recurring rules, late-fee policies, settings and billing activity in
the `billingStore`. Dashboard totals, invoice balances and outstanding reports
are calculated from those records and read-only demo payment allocations.

Monthly rent generation previews active allocations, applies configured
proration, excludes finalized checkouts and blocks duplicate invoices. Recurring
charges are previewed and applied manually; the frontend does not run a
background scheduler. Printable invoices include A4 print styling, and payment
recording remains isolated for the future Step 09 integration.

## Payment & Security Deposit Management

Payment routes are available under `/payments` and persist payment transactions,
allocations, receipts, deposits, deductions, refunds, settlements and settings.
Completed payments synchronize Step 08 invoice allocations through one
transactional action; cancellation and reversal remove the related allocation and
preserve audit history.

Security deposits are modeled as refundable liabilities, not rental revenue.
Only approved deductions and completed refunds affect the refundable balance.
Receipt reprints retain their original receipt number, and checkout settlement
does not release beds or alter resident occupancy.

## Folder Structure

```text
.
|-- index.html
|-- components.json
|-- src/
|   |-- app/
|   |   |-- providers/
|   |   `-- router/
|   |-- assets/
|   |-- components/
|   |   |-- ui/
|   |   |-- common/
|   |   |-- forms/
|   |   |-- tables/
|   |   `-- charts/
|   |-- constants/
|   |-- data/
|   |   |-- constants/
|   |   `-- mock/
|   |-- features/
|   |   |-- dashboard/
|   |   |-- properties/
|   |   |-- rooms/
|   |   |-- residents/
|   |   |-- bookings/
|   |   |-- check-in-out/
|   |   |-- billing/
|   |   |-- payments/
|   |   |-- expenses/
|   |   |-- staff/
|   |   |-- complaints/
|   |   |-- visitors/
|   |   |-- attendance/
|   |   |-- mess/
|   |   |-- inventory/
|   |   |-- agreements/
|   |   |-- notifications/
|   |   |-- reports/
|   |   |-- resident-portal/
|   |   |-- settings/
|   |   `-- subscription/
|   |-- hooks/
|   |-- layouts/
|   |-- services/
|   |   |-- api/
|   |   |-- mock/
|   |   `-- storage/
|   |-- store/
|   |-- styles/
|   `-- utils/
|-- .env.example
|-- .gitignore
|-- jsconfig.json
|-- package.json
`-- vite.config.js
```

Each business feature can own focused `components/`, `pages/`, `hooks/`,
`services/`, `data/`, and `schemas/` folders as needed. Every feature exposes its
intentional public surface through `index.js`; consumers should avoid importing
its internal implementation files directly.

## Directory Responsibilities

- `app/` - application bootstrap, providers, and route composition.
- `assets/` - imported images, icons, fonts, and other static source assets.
- `components/` - reusable UI shared across features; subfolders group primitive
  UI, common compositions, forms, tables, and charts.
- `layouts/` - page shells and structural layouts shared by route groups.
- `features/` - independently organized business capabilities.
- `hooks/` - application-wide React hooks that are not owned by one feature.
- `store/` - Zustand stores for genuinely cross-feature client state.
- `services/` - API clients, storage adapters, and temporary mock services.
- `data/` - static mock data and application-level data constants.
- `utils/` - small, reusable, framework-independent helper functions.
- `constants/` - shared configuration values and application constants.
- `styles/` - global styles and future Tailwind-related style entry points.

## Future Development Guidelines

1. Keep a capability's UI, domain rules, schemas, hooks, data, and service code
   inside its feature unless at least two features genuinely need it.
2. Put reusable presentational components in `components/`; keep business-aware
   components in the owning feature.
3. Keep route definitions in `app/router/` and compose providers in
   `app/providers/` rather than expanding the root component.
4. Use services as boundaries around network and storage access. UI components
   should not contain raw API request details.
5. Keep mock data under `data/mock/` or a feature's own `data/` folder, never
   mixed into presentation code.
6. Export through feature `index.js` files to keep internal modules private and
   refactoring safe.
7. Use JavaScript only and avoid TypeScript files.
8. Add future Shadcn UI components through the configured `components.json`
   aliases and preserve the existing JavaScript-only convention.
9. Add tests alongside the behavior they cover and keep the architecture free
   of backend, database, authentication, or payment-gateway implementations
   unless those are explicitly introduced in a later frontend integration step.
