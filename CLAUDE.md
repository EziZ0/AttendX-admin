# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A front-end-only clickable prototype for a meetings portal built with **EPAM UUI components** (v6.5.5) using the **Promo theme**. There is no backend—all data is static and loaded from `src/data.ts`.

## Commands

```bash
npm install         # Install dependencies
npm run dev         # Dev server at http://localhost:5173
npm run build       # Type-check with tsc + production build
npm run preview     # Serve the production build locally
```

## Architecture

### Data Layer (`src/data.ts`)
- **Single source of truth** for all mock data
- Exports TypeScript interfaces for all domain models (Meeting, Room, Person, etc.)
- Exports static arrays: `meetings`, `rooms`, `people`, `buildings`, etc.
- Helper functions: `personById()`, `roomById()`, `meetingById()`, `avatarUrl()`
- **`CURRENT_USER`**: The logged-in user object—change the `role` field (`'Admin'` or `'Employee'`) to test different permission levels

### Prototype State System
- Each screen has multiple demonstration states (empty, loading, errors, success, etc.)
- **States are stored in the URL** as `?state=<id>` for direct linking and screenshots
- `src/screens.ts`: Registry of all screens and their available states
- `src/ui/DemoBar.tsx`: 
  - `useDemoState()` hook reads/writes state from URL query params
  - `<DemoBar>` renders the state switcher at the bottom of each screen
- Example: `#/meetings/new?state=conflict` loads the meeting form in "room conflict" state

### Permissions (`src/utils/permissions.ts`)
- Role-based access control logic
- **Admin role**: Full access to all features (create/edit/delete meetings and rooms, manage attendance)
- **Employee role**: Can create meetings, edit own meetings (where they are host), scan QR codes as participant
- `getMeetingPermissions(meeting)`: Returns permission object for a specific meeting based on `CURRENT_USER`
- `getRoomPermissions()`: Room-specific permissions
- Key permissions: `canEditMeeting`, `canViewQR`, `canScanQR`, `canFinalizeAttendance`

### Routing (`src/App.tsx`)
- Uses `react-router-dom` v6 with `<Routes>` and `<Route>`
- All routes defined in a single file
- `<ScrollToTop>` component resets scroll on navigation
- Main routes: `/dashboard`, `/meetings`, `/rooms`, `/participants`, `/auth/*`
- Meeting-specific routes include ID params: `/meetings/:id/edit`, `/meetings/:id/qr/static`, etc.

### Page Structure
Pages are organized by feature area:
- `src/pages/auth/`: Authentication flows (SignIn, ForgotPassword, ResetPassword, SSO)
- `src/pages/meetings/`: Meeting list, form, details, QR code screens, attendance tracking
- `src/pages/rooms/`: Room list and form
- `src/pages/participants/`: Participant list with bulk invite

### UI Components (`src/ui/`)
- `AppShell.tsx`: Main layout with UUI `MainMenu`, navigation links, user avatar dropdown
- `DemoBar.tsx`: Prototype state switcher (not for production)
- `FormKit.tsx`: Form field wrappers with UUI `LabeledInput`
- `PageHeader.tsx`: Reusable page title component
- `Dialog.tsx`: Modal dialog wrapper using UUI modal components
- `States.tsx`: Empty state and error state components

### UUI Component Library
This project uses EPAM's UUI React component library:
- Import from `@epam/uui` for themed components (Button, TextInput, DataTable, etc.)
- Import from `@epam/uui-components` for base components (Dropdown, etc.)
- Import from `@epam/uui-core` for types and utilities
- Theme CSS variables available as `var(--uui-*)` (e.g., `--uui-divider-light`, `--uui-primary`)
- Custom styles in `src/app.css` read from UUI theme variables

### Icons (`src/icons.ts`)
- SVG icons imported as React components via `vite-plugin-svgr`
- Import pattern: `import IconName from '@epam/assets/icons/common/icon-name.svg?react'`
- Then export as named exports for use throughout the app

## Key Patterns

### Adding a New Screen
1. Create the page component in the appropriate `src/pages/` directory
2. Define its states in `src/screens.ts` (e.g., `export const NEW_SCREEN_STATES = [...]`)
3. Add the screen entry to the `screens` array in `src/screens.ts`
4. Add the route in `src/App.tsx`
5. Use `useDemoState(NEW_SCREEN_STATES)` in the component to read URL state
6. Render `<DemoBar>` at the bottom with the state options

### Testing Different User Roles
1. Open `src/data.ts`
2. Change `CURRENT_USER.role` to `'Admin'` or `'Employee'`
3. The app will reflect different permissions (buttons hidden/shown, actions allowed/blocked)

### Working with Static Data
- To add meetings/rooms/people: append to the arrays in `src/data.ts`
- Ensure IDs are unique and reference IDs match (e.g., `meeting.roomId` exists in `rooms`)
- Helper functions like `personById()` will throw if ID doesn't exist (intentional for catching data issues)

### Validation and Loading States
- UUI pattern: inline errors replace helper text under form fields
- Loading: use UUI `<Spinner>` for actions, `<TextPlaceholder>` for page loads
- Empty states: provide context about what's missing and offer next action
- All validation is client-side only (no server)

## Development Notes

- **No backend**: Every API call is simulated. Loading states use `setTimeout`; errors are triggered by demo state.
- **UUI console notice**: `[RouterContext] there is not Router Adapter provided` is harmless—navigation uses react-router, not UUI's link adapter.
- **Font loading**: First load fetches Source Sans Pro from EPAM CDN; without network it falls back to system font.
- **Prototype bar**: The `<DemoBar>` component is prototype-only scaffolding—remove it for production.
