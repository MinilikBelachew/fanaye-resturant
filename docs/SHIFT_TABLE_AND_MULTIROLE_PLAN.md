# Restorch Plan: Optional Shifts, Daily Bulk Table Assignment, No-Cashier Mode & Multi-Role Staff

> **Status:** Planning document only (no code implemented yet).  
> **Scope:** Covers both `fanaye-resturant` (frontend) and `fanaye-resturant-backend` (backend / Prisma).

---

## Part 1 — Optional Waiter & Cashier Shifts (Hide Clock-In/Out Without Breaking Data)

### 1.1 Independent Branch Settings

Add two independent boolean toggles on `BranchSettings` (`prisma/schema.prisma`):

- `waiterShiftRequired` (`waiter_shift_required`, default `true`)
- `cashierShiftRequired` (`cashier_shift_required`, default `true`)

> **Upgrade safety (`Restorch.exe`):** Migration SQL must use `ALTER TABLE "branch_settings" ADD COLUMN IF NOT EXISTS ... DEFAULT true;` so existing installations upgrade cleanly.

### 1.2 How It Works Under the Hood (Silent Auto-Shift)

Almost all operational tables (`TableSession`, `Order`, `Bill`, `Payment`, `CashDrop`, `CashierFinancialSession`, `DailyCloseWaiterLine`) have required (`NOT NULL`) foreign keys pointing to `shift_sessions.id`. Leaving `shiftSessionId = null` would break orders, billing, cash custody, and daily close.

Instead, when a role's shift requirement is `OFF`:

1. **`IdentityContextService` (`identity-context.service.ts`):**
    - If `roleCode === 'WAITER'` and `waiterShiftRequired === false` (or `roleCode === 'CASHIER'` and `cashierShiftRequired === false`):
    - Check if an `OPEN` `ShiftSession` exists for **today's `businessDate`**.
    - If an older day's auto-opened shift is still `OPEN`, close it silently (`state: 'CLOSED'`, `clockOutAt: now`) so daily **Collected / Dropped / Still on you** numbers reset cleanly per day.
    - If none exists for today, **auto-create one `OPEN` `ShiftSession`** (no weekly schedule check required).
    - `context.shiftSessionId` is always populated — zero `403 SHIFT_REQUIRED` errors.
2. **Cashier Drawer (`cashierShiftRequired === false`):**
    - `ensureCashierFinancialSession` (`cash-custody.service.ts`) already opens a drawer automatically (`openingFloat = 0`) when receiving drops or opening Reconciliation.
    - Keep **Reconciliation** and **Daily Close** visible under Cashier's **Close** menu (`nav.ts`) while hiding `/cashier/shift`.
3. **`DailyCloseService` (`daily-close.service.ts`):**
    - Auto-close open background waiter/cashier shifts during Daily Close instead of blocking on manual clock-out.

### 1.3 Frontend UI Changes When `OFF`

- **Waiter (`waiterShiftRequired === false`):** Hide `/waiter/shift` from Waiter sidebar/nav (`nav.ts`) and suppress `SHIFT_REQUIRED` clock-in prompts.
- **Cashier (`cashierShiftRequired === false`):** Hide `/cashier/shift` from Cashier sidebar/nav (`nav.ts`) and suppress clock-in prompts on Cash drops / Bills.
- **Manager / Owner Settings:** Expose the two toggles (`Waiter Shift Clock-In/Out`, `Cashier Shift Clock-In/Out`) per branch.

---

## Part 2 — Daily Table Assignment Without Shifts + Bulk Select (Place & Range)

### 2.1 Requirement

In restaurants with no Morning/Afternoon shifts (`waiterShiftRequired === false`), managers still assign waiters **by day of week** (`Mon`–`Sun`) — for example: _"On Monday, assign Abebe to Main Dining Tables 1–15."_

### 2.2 Backend Behavior

- **`floor.service.ts` & `staff-coverage.service.ts`:**
    - When `waiterShiftRequired === false`, resolve/store `diningTableShiftCoverage` against a single default daily branch bucket (`shiftDefinitionId` — auto-picking the branch's first active `ShiftDefinition` or lazily creating an internal `"Daily"` `00:00–23:59` bucket if none exists).
    - Day codes (`Mon..Sun`) remain active in `diningTableShiftCoverage`, so daily waiter rotation continues to enforce which waiter sees and opens each table on each day.

### 2.3 Frontend UI (`AssignTablesSheet.tsx` & `AddEditStaffSheet.tsx`)

1. **Hide Shift Step when `waiterShiftRequired === false`:**
    - Remove the Shift selector row (`Morning` / `Afternoon` / `Evening` buttons and shift times).
    - **Keep Day tabs (`Mon`–`Sun`) visible**, along with **Day Off**, **Copy `{day}` to all**, and **Clear `{day}`**.
2. **Bulk Select Controls:**
    - **By Place / Area (`location.name`):** Add **`Select all`** / **`Clear`** buttons directly on each area header (e.g., `Main Dining`, `VIP`, `Garden`).
    - **By Table Number Range (`1–15`):** Add compact `From #` – `To #` inputs + **`Select range`** button (e.g. `1` to `15`) scoped to the selected area or whole floor.
    - **Taken Table Handling:** Default to skipping tables already assigned to another waiter on that day (with an optional `"Include / reassign taken tables"` toggle).
    - **Multi-Day Copy:** Quick checkboxes/pills to copy a day's selection (e.g. Monday) to chosen days (`Mon`, `Wed`, `Fri`, or `All days`).

---

## Part 3 — No-Cashier Restaurants & Combined Roles (e.g., Waiter + Kitchen)

### 3.1 The Problem

- **Restaurant Case A (Current):** No separate Cashier exists, and **one staff member works as both Waiter AND Kitchen (`STATION_OPERATOR`)**.
- **Future Restaurants:** Other combinations will arise (e.g., `Waiter + Cashier`, `Cashier + Barista`, `Waiter + Kitchen + Cashier`, `Chef + Store Manager`, or single-operator kiosk).

### 3.2 Possible Architectural Options

#### Option A — Multi-Role Assignments + 1-Click Workspace Switcher _(Recommended)_

Allow one `TenantStaffMembership` to hold **multiple `StaffRoleAssignment` rows** (currently `identity-context.service.ts` only reads `roleAssignments[0]`) and build `workspaces[]` from **all active roles** on that membership (plus their assigned `stationId` when one of the roles is `STATION_OPERATOR`).

- **How it works:**
    1. **Staff Form (`AddEditStaffSheet`):** Manager selects a **Primary Role** (e.g. `WAITER`) and optional **Additional Roles** (e.g. `STATION_OPERATOR` → pick Station: `Kitchen`).
    2. **Workspace Switcher (`AppTopBar` / `DesktopSidebar`):** Staff logged in with `[WAITER, STATION_OPERATOR]` sees a **1-click role/workspace switch** (`Waiter ⇄ Kitchen`) without logging out or using two phones/accounts.
    3. **Active Role Token / Header:** Switching sends `x-active-role` (or switches via `/auth/switch-workspace`, validated against the user's `staff_role_assignments` in DB) so both frontend routes (`/waiter/*` vs `/kitchen/*`) and backend CASL + `roleCode` checks apply cleanly.
    4. **Pair with "No-Cashier Mode" (`cashierlessMode` / `waiterSelfBillEnabled` on `BranchSettings`):**
        - Grants `WAITER` permission to **generate bills directly** (`bill.generate` / auto-generate bill on payment click) instead of sending a `BillRequest` to an absent Cashier.
        - Lets **Owner / Manager** (or a designated Waiter with `cashier` / `report.manage`) receive cash or auto-settle Waiter cash directly during **Daily Close** (bypassing the missing Cashier step).
- **Pros:** Reuses all existing `/waiter/*`, `/kitchen/*`, `/barista/*`, `/cashier/*` screens; cleanly supports **any** future role combination (`Waiter + Kitchen`, `Waiter + Cashier`, `Kitchen + Store`, etc.) without inventing hybrid roles.
- **Cons:** Requires updating `identity-context.service.ts` to read all `roleAssignments` + validate active workspace selection, plus adding a workspace switcher UI.

#### Option B — Waiter + Embedded Kitchen / Self-Bill Feature Toggles _(Quickest short-term, harder to scale)_

Keep 1 role (`WAITER`) and add branch/staff feature flags:

- `waiterCanGenerateBill` (skip Cashier for bill creation)
- `waiterCanAccessKds` + optional `stationId` on Waiter (renders a **Kitchen Queue** tab inside the Waiter app).
- **Pros:** Faster to implement solely for Waiter + Kitchen.
- **Cons:** Does not generalize when the next restaurant wants _Cashier + Kitchen_, _Barista + Butcher_, or _Waiter + Cashier_ — each combination forces new ad-hoc flags and duplicated pages.

#### Option C — Permission-Driven Dynamic Workspace (Full Custom Role Builder)

Move away from role-specific URL trees (`/waiter/*`, `/kitchen/*`, `/cashier/*`) and drive all navigation & backend checks purely from `permissions[]` (`abilityRules`), letting each restaurant build custom roles (e.g. `"All-in-One Floor & Kitchen"` with `table.* + order.* + station.* + bill.generate`).

- **Pros:** Maximum flexibility for arbitrary custom roles.
- **Cons:** Largest refactor, because current routing (`homePath.ts`, `nav.ts`) and several backend guards explicitly check `context.roleCode === 'WAITER' | 'CASHIER' | 'STATION_OPERATOR'`.

---

## Recommended Implementation Order

1. **Phase 1 — No-Cashier Support + Shift Toggles + Daily Bulk Table Assignment:**
    - `BranchSettings`: `waiterShiftRequired`, `cashierShiftRequired`, `waiterCanGenerateBill` (No-Cashier self-checkout + Manager/Owner direct Daily Close).
    - Silent daily `ShiftSession` provisioning in `IdentityContextService` & cleanup in `DailyCloseService`.
    - Hide shift UI & add Area + `From # – To #` bulk table selection in `AssignTablesSheet.tsx`.
2. **Phase 2 — Multi-Role Staff (`Waiter + Kitchen` and all future combos):**
    - Multi-role selection in `AddEditStaffSheet` (`staff_role_assignments` already supports multiple rows in `schema.prisma`).
    - Expand `workspaces[]` in `IdentityContextService` to emit one workspace per assigned role + active workspace switcher in `AppTopBar` / `DesktopSidebar`.
