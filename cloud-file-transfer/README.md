# Cloud File Transfer System

Full stack file upload and download application with a React/Vite frontend and Flask backend, backed by Firebase Storage and Firestore.

## Structure

```text
cloud-file-transfer/
  backend/
  frontend/
```

## Backend setup

1. Create a virtual environment inside `cloud-file-transfer/backend`.
2. Install dependencies from `requirements.txt`.
3. Copy `.env.example` to `.env` and adjust values if needed.
4. Make sure your Firebase service account JSON is available and referenced by `FIREBASE_SERVICE_ACCOUNT`.
5. Run `python app.py`.

## Frontend setup

1. Install dependencies inside `cloud-file-transfer/frontend`.
2. Copy `.env.example` to `.env`.
3. Run `npm run dev`.

## Deploy

- Frontend: Vercel can deploy `cloud-file-transfer/frontend` directly. Set `VITE_API_BASE_URL` to your Render backend URL.
- Backend: Render can use [`render.yaml`](/c:/CLG/CLG%20Codes/OSCN%20Project/cloud-file-transfer/render.yaml). Upload the Firebase service account JSON as a secret file and mount it at `/etc/secrets/firebase-key.json`.
