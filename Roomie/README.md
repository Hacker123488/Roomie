# 🏠 Roomie — Find Your Perfect Flat Partner

A full-stack room-sharing and flatmate-matching platform. Roomie helps people find roommates who share their budget, location, and lifestyle — so they can split the rent and live better.

---

## ✨ Features

- **Browse & Search** — Filter listings by city, listing type, max rent, and interests
- **Post Listings** — "I have a room" or "I need a room" with photo uploads
- **Interest Matching** — Tag yourself with hobbies, lifestyle preferences, and habits
- **Ratings & Reviews** — Honest feedback system to build trust between roommates
- **User Profiles** — Lifestyle details: diet, sleep schedule, smoking, pets, and more
- **Secure Auth** — Email/password and Google OAuth via Supabase Auth

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + Vite |
| Routing | TanStack Router (file-based) |
| Data Fetching | TanStack Query (React Query) |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth (email + Google OAuth) |
| Storage | Supabase Storage (listing photos) |
| Validation | Zod |

---

## 🚀 Getting Started

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd Roomie
npm install
```

### 2. Set up Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. In the Supabase dashboard, open **SQL Editor** and run all migrations from `supabase/migrations/` in order:
   - `20260712173423_...sql` — Creates `profiles`, `listings`, `reviews` tables with RLS
   - `20260712173505_...sql` — Additional setup
   - `20260712173532_...sql` — Storage policies helper
   - `20260713_storage_bucket.sql` — Creates the `roomie-photos` storage bucket

### 3. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

> Find these in: Supabase Dashboard → Your Project → Settings → API

### 4. Run the development server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## 📁 Project Structure

```
Roomie/
├── index.html              # HTML entry point
├── .env.example            # Environment variable template
├── vite.config.ts          # Vite + React + Tailwind config
├── src/
│   ├── main.tsx            # React app entry point
│   ├── styles.css          # Global styles & Tailwind tokens
│   ├── lib/
│   │   ├── supabase.ts         # Supabase client (import from here)
│   │   ├── supabase-types.ts   # Database TypeScript types
│   │   ├── supabase-hooks.ts   # useAuth() hook
│   │   └── utils.ts            # cn() and other utilities
│   ├── routes/
│   │   ├── __root.tsx          # Root layout (Navbar + Outlet)
│   │   ├── index.tsx           # Landing page
│   │   ├── auth.tsx            # Login / Signup
│   │   └── _authenticated/     # Protected routes
│   │       ├── route.tsx           # Auth guard
│   │       ├── browse.tsx          # Browse listings
│   │       ├── new-listing.tsx     # Create listing
│   │       ├── profile.tsx         # Edit profile
│   │       └── listings.$id.tsx    # Listing detail + reviews
│   └── components/
│       ├── Navbar.tsx
│       └── ui/                 # shadcn/ui components
└── supabase/
    └── migrations/         # PostgreSQL schema migrations
```

---

## 🗄 Database Schema

### `profiles`
Auto-created on signup. Stores lifestyle details for matching.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | FK → `auth.users` |
| `full_name` | TEXT | |
| `age` | INT | |
| `gender` | TEXT | |
| `occupation` | TEXT | |
| `city` | TEXT | |
| `bio` | TEXT | |
| `smoking` | TEXT | `never` \| `sometimes` \| `often` |
| `drinking` | TEXT | `never` \| `sometimes` \| `often` |
| `diet` | TEXT | `veg` \| `non-veg` \| `vegan` \| `any` |
| `sleep_schedule` | TEXT | `early_bird` \| `night_owl` \| `flexible` |
| `pets` | TEXT | `have` \| `ok` \| `no` |
| `interests` | TEXT[] | Free-form tags |

### `listings`
Room or flatmate postings.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | FK → `auth.users` |
| `listing_type` | TEXT | `offering` \| `seeking` |
| `title` | TEXT | |
| `description` | TEXT | |
| `city` | TEXT | Indexed |
| `area` | TEXT | Optional neighbourhood |
| `rent` | INT | Monthly rent in ₹ |
| `room_type` | TEXT | `private` \| `shared` \| `1bhk` etc. |
| `photos` | TEXT[] | Public URLs from Supabase Storage |
| `amenities` | TEXT[] | Tags like wifi, gym, pets ok |
| `is_active` | BOOLEAN | |

### `reviews`
One review per reviewer-reviewee pair.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `reviewer_id` | UUID | FK → `auth.users` |
| `reviewee_id` | UUID | FK → `auth.users` |
| `rating` | INT | 1–5 |
| `comment` | TEXT | |

---

## 🔐 Security

- **Row Level Security (RLS)** is enabled on all tables
- Users can only modify their own listings, profile, and reviews
- Photo uploads are scoped to the user's own folder (`{user_id}/{file}`)
- Anon key is safe to expose in the frontend (Supabase's design)

---

## 📜 Available Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start Vite dev server (port 5173) |
| `npm run build` | Production build |
| `npm run preview` | Preview production build locally |
| `npm run lint` | ESLint check |
| `npm run format` | Prettier format |

---

## 🤝 Contributing

1. Fork the repo
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push and open a PR

---

## 📄 License

MIT License — feel free to use this project in your portfolio.
