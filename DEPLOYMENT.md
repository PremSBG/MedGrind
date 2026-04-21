# MedGrind v2 — Deployment Guide

## Architecture Overview

```
Vercel (client) ──► Render (server) ──► MongoDB Atlas
                         │
                    Firebase Admin SDK
                         │
                    Firebase Auth (client-side)
```

---

## 1. MongoDB Atlas

1. Sign up at https://cloud.mongodb.com (free tier)
2. Create a new cluster (M0 Free)
3. Database Access → Add user with password
4. Network Access → Add IP `0.0.0.0/0` (allow all, for Render)
5. Connect → Drivers → copy the connection string
6. Replace `<password>` with your DB user password

---

## 2. Firebase

1. Go to https://console.firebase.google.com
2. Create project → disable Google Analytics (optional)
3. **Authentication** → Get Started → Enable **Email/Password** and **Google**
4. Add your Vercel domain to Authorized Domains after deploying

### Client keys (Frontend)
- Project Settings → General → Your apps → Web app → Register app
- Copy `firebaseConfig` values to Vercel env vars (see below)

### Server keys (Backend)
- Project Settings → Service Accounts → Generate new private key
- Download the JSON file
- Extract: `project_id`, `client_email`, `private_key` → add to Render env vars

---

## 3. Render (Backend)

1. Go to https://render.com → New → Web Service
2. Connect your GitHub repo
3. Settings:
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `node src/app.js`
   - Node version: 20

4. Environment Variables:
```
PORT=5000
NODE_ENV=production
MONGODB_URI=<your Atlas URI>
CORS_ORIGIN=https://your-app.vercel.app
FIREBASE_PROJECT_ID=<from service account JSON>
FIREBASE_CLIENT_EMAIL=<from service account JSON>
FIREBASE_PRIVATE_KEY=<from service account JSON, keep the \n escapes>
```

5. Deploy → copy the Render URL (e.g. `https://medgrind.onrender.com`)

---

## 4. Vercel (Frontend)

1. Go to https://vercel.com → New Project → Import GitHub repo
2. Framework: Vite
3. Root Directory: `client`
4. Build Command: `npm run build`
5. Output Directory: `dist`

6. Environment Variables:
```
VITE_API_URL=https://medgrind.onrender.com/api
VITE_FIREBASE_API_KEY=<from Firebase Web app config>
VITE_FIREBASE_AUTH_DOMAIN=<project>.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=<project-id>
VITE_FIREBASE_APP_ID=<app-id>
```

7. Deploy → copy the Vercel URL

8. Go back to Firebase → Authentication → Settings → Authorized Domains → Add your Vercel URL

---

## 5. Make First Admin

After deploying:

1. Register an account on the live app
2. In MongoDB Atlas → Browse Collections → `users` collection
3. Find your user document → edit `role` field to `"admin"`
4. Refresh the app — you'll see the Admin tab in the navbar

Alternatively, use the MongoDB shell:
```js
db.users.updateOne({ email: "your@email.com" }, { $set: { role: "admin" } })
```

---

## 6. Local Docker Testing

```bash
# Copy and fill env files
cp server/.env.example server/.env.dev
cp client/.env.example client/.env.dev

# Start everything
make dev

# Verify health
curl http://localhost:5000/health
```

---

## Scaling Notes

- MongoDB Atlas M0 (free): 512MB storage, shared CPU — fine for development/small communities
- Render free tier: spins down after 15min inactivity — upgrade to Starter ($7/mo) for always-on
- Vercel free tier: unlimited hobby deployments
- Firebase Authentication: free for up to 10,000 monthly active users
