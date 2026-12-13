# Sticky Notes

An interactive, canvas-based sticky-note workspace.

[Live Demo](https://notes.namedjustin.com)

## Features

### Accounts and workspaces

- Sign in with an existing account. There is currently no self-service account registration.
- Create, view, open, and delete workspaces.
- Workspaces and their notes are stored by the backend and associated with the signed-in account.

### Sticky notes and canvas

- Pan the canvas by dragging and zoom in or out with the mouse wheel.
- Add a note at the center of the current view.
- Move notes by dragging them and bring them to the front through interaction.
- Resize notes from their edges or corners.
- Double-click a note to edit its text; click away to finish editing.
- Delete notes individually.
- Note text, position, and size are saved automatically. The editor shows save progress and reports save errors.

## Built with

- Frontend: Angular 22, TypeScript, HTML, and CSS
- Backend: PHP 8.4+, MariaDB
- Login verification: Cloudflare Turnstile
