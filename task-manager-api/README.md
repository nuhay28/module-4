# Task Manager API

NestJS backend with Users, Auth, Tasks, Uploads and Mail modules behind one shared request pipeline.
No database: users and tasks live in memory and are lost when the server restarts.

## Run
```bash
npm install
cp .env.example .env      # then fill in the values
npm run start:dev
```
Set `JWT_SECRET` to a long random string and `STAFF_EMAIL` / `STAFF_PASSWORD` for the seeded staff account.
SMTP values are optional locally (use a Mailtrap or Ethereal sandbox); without them the welcome email is skipped.
Never commit `.env` or `uploads/`.

## Request pipeline
Middleware (request ID + log) -> guards (JWT, then role) -> ValidationPipe -> controller -> service -> exception filter.
Global: Helmet, CORS limited to `FRONTEND_ORIGIN`, throttler (10 req/min; login 5 req/min), timing interceptor.

## Endpoints
| Method and path | Access | Success | Common errors |
|---|---|---|---|
| POST /auth/register | Public | 201 | 400, 409 |
| POST /auth/login | Public, strict throttle | 200 | 400, 401, 429 |
| GET /users/me | Logged in | 200 | 401 |
| POST /tasks | Logged in | 201 | 400, 401 |
| GET /tasks/mine | Logged in | 200 | 401 |
| GET /tasks/:id | Owner | 200 | 401, 404 |
| PATCH /tasks/:id | Owner | 200 | 400, 401, 404 |
| DELETE /tasks/:id | Owner | 200 | 401, 404 |
| GET /tasks/all | Staff only | 200 | 401, 403 |
| POST /uploads (field `file`) | Logged in | 201 | 400, 401, 413 |

Uploads: one file, max 5 MB, JPEG/PNG/PDF only, saved to `./uploads` under a server-generated name.

## Security notes
- Passwords hashed with bcrypt, never returned or logged.
- Public registration always creates role `user`; extra fields such as `role` are rejected (400).
- Task owner comes from the token, never from the body. Another user's task returns 404.
- Unknown email and wrong password return the same 401 message.
- Exception filter hides internal error details.
