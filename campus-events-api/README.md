# Campus Events API (Campus Fair)

NestJS API for campus events and their sessions. JWT authentication was built earlier; this task adds
resource-level authorization: deciding whether a given user may act on a given event or session.

## Roles

| Role | What it may do |
|---|---|
| `admin` | Manage every event and session. |
| `organizer` | Create events. Update and delete only the events they own, and the sessions of those events. |
| `student` | View published events and their sessions only. |

## How ownership is checked

Every event stores an `ownerId`. When an event is created, the server sets `ownerId` from `req.user.id`
(taken from the verified JWT). It is never read from the request body. To update or delete an event,
or to change its sessions, the service compares `req.user.id` with `event.ownerId`. Admins skip this check.

Sessions have no owner of their own. Their owner is the owner of the parent event, so the parent event
is checked first. A session is only found if its `eventId` matches the event ID in the URL.

## Why 403 and 404

- **403 Forbidden** is returned to a student who tries to change something. They are signed in, but their
  role does not allow writing. The `RolesGuard` stops them before any data is loaded.
- **404 Not Found** is returned when an organizer reaches for an event that is not theirs, or when the
  event or session does not exist. Both cases use the same message, so the API never confirms that
  someone else's event exists.

## Where the checks live

1. **`RolesGuard` and `@Roles()`** (`auth/`): the coarse gate. Students are blocked on write routes.
2. **`EventPolicy`** (`events/event.policy.ts`): pure decision functions `canManage` and `canView`.
   One ownership rule, reused for events and sessions.
3. **`EventsService`** (`events/events.service.ts`): loads the resource, asks the policy, then changes data.
   The service checks too, so a future caller that skips the controller cannot bypass ownership.

## Protected routes

| Route | Who | Results |
|---|---|---|
| `PATCH /api/events/:id` | admin, owning organizer | 200, 400, 401, 403, 404 |
| `PATCH /api/events/:eventId/sessions/:sessionId` | admin, owning organizer | 200, 400, 401, 403, 404 |

## Running the project

    npm install
    cp .env.example .env     # then fill in the secrets
    npm run start:dev

Do not commit `.env`.

## Test accounts

The server creates these accounts at every start. They use the password set as `SEED_PASSWORD` in `.env`.

| Email | Role | ID |
|---|---|---|
| admin@example.com | admin | 1 |
| organizer@example.com | organizer | 2 (owns event 1) |
| organizer2@example.com | organizer | 3 |

Any account registered through `/api/auth/register` is a student. Data is kept in memory, so it resets on restart.
Access tokens last 15 minutes; log in again if a request returns 401.

## How to test

Use Thunder Client or Postman. Log in at `POST /api/auth/login`, then send the token as a Bearer token.

| No. | Test | Expected |
|---|---|---|
| 1 | Student edits event 1 | 403 |
| 2 | Organizer (id 2) edits own event 1 | 200 |
| 3 | Organizer 2 (id 3) edits event 1 | 404 |
| 4 | Admin edits event 1 | 200 |
| 5 | Organizer (id 2) edits session 1 of event 1 | 200 |
| 6 | Organizer 2 (id 3) edits session 1 of event 1 | 404 |
| 7 | Student edits session 1 | 403 |

Screenshots of each test (token used, request, status code) are in the `evidence/` folder.