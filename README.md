# Sticky Notes

An interactive, canvas-based sticky-note workspace.

[Live Demo](https://notes.namedjustin.com)

## Features

### Accounts and workspaces

- Sign in with an existing account; public account registration is not available.
- Continue as a local user without signing in.
- Create, view, open, and delete workspaces.
- Signed-in workspaces are stored by the backend and associated with the account.
- Local workspaces are stored in the browser's `localStorage`. They persist in that browser for this site, but are not synced to the account or other devices.
- Logging out returns to the login page; it does not delete local workspaces.

### Sticky notes and canvas

- Pan the canvas by dragging it, and zoom with the mouse wheel.
- Add a note at the center of the current view.
- Move notes by dragging them; interacting with a note brings it to the front.
- Resize notes from their edges or corners.
- Double-click a note to edit its text, then click elsewhere to finish editing.
- Delete notes individually.
- Note text, position, and size are saved automatically. The editor shows save progress and reports errors.

## Built with

- Frontend: Angular 22, TypeScript, HTML, and CSS
- Backend: PHP 8.4+, MariaDB
- Login verification: Cloudflare Turnstile
