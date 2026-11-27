# College Event Management System

**Discover. Register. Participate.**

A full-stack responsive College Event Management System built with React, TypeScript, Tailwind CSS, Express.js, Firebase Authentication, and Cloud Firestore. Students can browse campus events, register with automatic profile pre-fill and atomic seat reservation, and manage their event passes. Administrators have a role-protected dashboard to create, publish, edit, and delete events, seed sample events, track attendance, and export participant rosters to CSV.

---

## Key Features

### Student Portal
- **Firebase Authentication**: Student sign-up and login with Email/Password or Google Sign-In. Passwords are managed exclusively by Firebase Authentication and never stored in Firestore.
- **Event Discovery**: Search by event title, venue, or organizer; filter by category (`Technical`, `Cultural`, `Sports`, `Workshop`, `Seminar`, `Hackathon`), date, and status (`Upcoming`, `Completed`, `All`).
- **Atomic Event Registration**:
  - Auto-fills student name, student ID, college email, department, and year from the student's profile.
  - Enforces login, required field validation, registration deadline, published status, seat capacity, and duplicate registration prevention using both Express server-side validation and Firestore atomic transactions (`eventId__studentUid`).
  - Generates a unique registration pass ID (`REG-...`).
- **My Registrations**: View registered events, registration IDs, status (`confirmed`, `attended`, `cancelled`), event dates and venues, edit student profile details, and cancel registrations with seat release.

### Admin Dashboard
- **Verified Role Protection**: Protected routes and Firestore security rules verify administrator privileges via verified Firebase Auth email or `/admins/{uid}` records—never relying on client-side passwords or browser storage.
- **Live Statistics**: Total events, upcoming events, registered participants, total students, and completed events.
- **Event Management**: Create, edit, delete, publish/unpublish (`draft` / `published` / `completed`), configure deadlines and seat limits, select campus banner images, or seed the 5 sample college events.
- **Participant Management**: Search participants by name, student ID, email, or registration ID; filter by event and department; inspect full details; update attendance/registration status; cancel registrations; and export rosters as sanitized CSV via `/api/registrations/export-csv`.

---

## Project Structure

```text
college-event-management/
├── public/
│   ├── images/
│   └── favicon.svg
├── src/
│   ├── assets/images/
│   ├── components/
│   │   ├── AdminShell.tsx
│   │   ├── ConfirmationModal.tsx
│   │   ├── EmptyState.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── EventCard.tsx
│   │   ├── EventDetails.tsx
│   │   ├── Footer.tsx
│   │   ├── LoadingSpinner.tsx
│   │   ├── Navbar.tsx
│   │   ├── ProtectedRoute.tsx
│   │   └── RegistrationForm.tsx
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── useToast.ts
│   ├── pages/
│   │   ├── AddEvent.tsx
│   │   ├── AdminDashboard.tsx
│   │   ├── AdminLogin.tsx
│   │   ├── EditEvent.tsx
│   │   ├── EventDetailsPage.tsx
│   │   ├── Events.tsx
│   │   ├── Home.tsx
│   │   ├── ManageEvents.tsx
│   │   ├── ManageParticipants.tsx
│   │   ├── MyRegistrations.tsx
│   │   ├── NotFound.tsx
│   │   ├── StudentLogin.tsx
│   │   └── StudentRegister.tsx
│   ├── services/
│   │   ├── authService.ts
│   │   ├── eventService.ts
│   │   ├── firebase.ts
│   │   └── registrationService.ts
│   ├── types/
│   │   ├── Event.ts
│   │   ├── Registration.ts
│   │   └── Student.ts
│   ├── utils/
│   │   ├── dateUtils.ts
│   │   └── validation.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── server/
│   ├── controllers/
│   │   ├── eventController.ts
│   │   └── registrationController.ts
│   ├── middleware/
│   │   ├── authMiddleware.ts
│   │   └── errorMiddleware.ts
│   ├── routes/
│   │   ├── eventRoutes.ts
│   │   └── registrationRoutes.ts
│   └── server.ts
├── .env.example
├── .gitignore
├── firebase-blueprint.json
├── firestore.rules
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Setup & Installation

### 1. Prerequisites
- Node.js `v20+` (tested on `v22`)
- A Firebase project with **Cloud Firestore** and **Firebase Authentication** enabled

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` (never commit `.env` to Git):
```bash
cp .env.example .env
```
Set `ADMIN_EMAIL` to your verified administrator email address, and ensure `firebase-applet-config.json` contains your Firebase web configuration (`projectId`, `apiKey`, `authDomain`, `firestoreDatabaseId`, `appId`).

### 4. Configure Firebase Authentication Providers
In the [Firebase Console](https://console.firebase.google.com/):
1. Open **Authentication -> Sign-in method**.
2. Ensure **Google** is enabled.
3. Enable **Email/Password** if you want students and administrators to register/sign in with email and password directly.
4. Deploy `firestore.rules` to your Firestore database (via AI Studio provisioning or `firebase deploy --only firestore:rules`).

### 5. Local Development
Runs Express + Vite middleware together on port `3000`:
```bash
npm run dev
```
Open `http://localhost:3000`.

### 6. Production Build & Start
```bash
npm run build
npm start
```

### 7. Seeding Sample Events
1. Sign in to `/admin/login` using your authorized administrator account.
2. On the Admin Dashboard (`/admin`), click **Seed 5 Sample Events** to create:
   - *AI & Machine Learning Workshop* (Technical · Computer Science Seminar Hall)
   - *National Level Hackathon* (Technical · College Innovation Lab)
   - *Cultural Fest 2026* (Cultural · College Auditorium)
   - *Inter-Department Sports Meet* (Sports · College Sports Ground)
   - *Cyber Security Awareness Seminar* (Seminar · Main Conference Hall)

---

## GitHub Repository Guidelines

- Repository name: `college-event-management-system`
- `.gitignore` excludes `node_modules/`, `.env`, `.env.*`, `dist/`, `server.js`, and any `*service-account*.json` / `*firebase-adminsdk*.json` keys.
- Never commit private credentials or service account files to version control.
