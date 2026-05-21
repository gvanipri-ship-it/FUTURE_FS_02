# CRM Lead Manager

A full-stack CRM application for managing client leads from website contact forms.

## Tech Stack

- **Frontend**: React 18, React Router v6, Axios, react-hot-toast
- **Backend**: Node.js, Express, JWT authentication
- **Database**: MongoDB with Mongoose

## Features

- Lead listing with search, filter by status/source/priority, and pagination
- Inline status updates (new → contacted → qualified → converted → lost)
- Notes & follow-ups per lead with type tagging (call, email, meeting, etc.)
- Secure admin access with JWT — first registered user becomes admin
- Role-based access: admins can delete leads and manage users
- Dashboard with stats by status, source, and weekly new leads
- Responsive design

## Project Structure

```
crm-app/
├── backend/
│   ├── models/         User, Lead, Note
│   ├── routes/         auth, leads, notes
│   ├── middleware/     JWT auth, role guard
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/ Layout, LeadModal, NoteForm, NoteItem
    │   ├── context/    AuthContext
    │   ├── pages/      Dashboard, Leads, LeadDetail, Users, Login
    │   └── services/   axios instance
    └── public/
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)

### Backend Setup

```bash
cd crm-app/backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and a strong JWT_SECRET
npm run dev
```

### Frontend Setup

```bash
cd crm-app/frontend
npm install
npm start
```

The frontend proxies API calls to `http://localhost:5000` via the `proxy` field in `package.json`.

### First Login

1. Open `http://localhost:3000`
2. Register the first user — they automatically become **admin**
3. Subsequent users require admin authentication to create

## API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register user (first = admin) |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/auth/me` | Get current user |
| GET | `/api/auth/users` | List users (admin only) |

### Leads
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/leads` | List leads (filter, paginate) |
| GET | `/api/leads/stats` | Dashboard stats |
| GET | `/api/leads/:id` | Get lead with notes |
| POST | `/api/leads` | Create lead |
| PATCH | `/api/leads/:id` | Update lead |
| DELETE | `/api/leads/:id` | Delete lead (admin only) |

### Notes
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/notes/lead/:leadId` | Get notes for a lead |
| POST | `/api/notes` | Create note |
| PATCH | `/api/notes/:id` | Update note |
| DELETE | `/api/notes/:id` | Delete note |

## Security

- Passwords hashed with bcrypt (12 rounds)
- JWT tokens with configurable expiry
- Rate limiting on all API routes (100 req / 15 min)
- Input validation with express-validator
- Admin-only routes protected by role middleware
- CORS restricted to frontend origin in production
