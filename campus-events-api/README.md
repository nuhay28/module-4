## JWT Authentication

### Token flow
1. Register: the password is hashed with Argon2. New users get the student role.
2. Login: returns an access token (15 minutes) and a refresh token (7 days).
3. Send the access token as "Authorization: Bearer <token>". All routes are protected except register, login and refresh.
4. Refresh: returns a new token pair. Only the Argon2 hash of the latest refresh token is stored, so older ones are rejected.
5. Logout: clears the stored refresh hash.

### Secrets
Copy .env.example to .env and set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET to two different random values. Never commit .env.

### Limitations
- After logout, an issued access token may still work until it expires.
- Users are stored in memory and are cleared when the app restarts.

### Run
npm install, then npm run start:dev. Swagger: http://localhost:3000/docs

## Authorization
- Admin: manages all events and sessions.
- Organizer: creates events and manages only their own events and sessions.
- Student: views published events and their sessions.
- The event owner is taken from the token, never from the request body.
- Local demo accounts: admin@example.com, organizer@example.com, organizer2@example.com. Set SEED_PASSWORD in .env.
