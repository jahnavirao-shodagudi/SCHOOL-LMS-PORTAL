# EDUVANTA — School Learning Management System

> Empowering Education. Connecting Futures.

Full-stack School Learning Management System built for Indian schools (CBSE, ICSE, State Board) with four role-based portals (**Admin**, **Teacher**, **Student**, **Parent**), Cloud Firestore persistence, hardened security rules, and an Express REST API layer.

## Key Modules

- **Authentication & Role Onboarding**: Google Sign-In works immediately out of the box. Email & Password sign-in/registration and password reset are also supported (enable Email/Password in Firebase Console → Authentication → Sign-in method).
- **Admin Portal**: Live school analytics (Recharts), Student & Teacher CRUD, Classes & Subjects management, INR Fee Structures & Payment Ledger, Notices, Events, Reports, and an Admin-only **Preview Portal View** switcher to inspect all four roles.
- **Teacher Portal**: Class & student overview, course & chapter resource uploads, assignment publishing & grading queue, daily attendance register marking, and examination marks entry with auto CBSE grading (A1–E).
- **Student Portal**: Visual course cards with chapter progress tracking, assignment submissions with server-side file validation, timetable, attendance summary, and downloadable report cards.
- **Parent Portal**: Linked ward profiles, attendance, published marks, fee payment status in INR, teacher feedback, and school circulars.

## Express Backend Endpoints (`/api`)

- `GET /api/health` — Server and Firebase config check
- `GET /api/meta` — Platform metadata & boards
- `POST /api/validate/student` — Zod validation for student records
- `POST /api/validate/assignment` — Zod validation for assignments
- `POST /api/validate/fee` — Zod validation for fee payments
- `POST /api/validate/upload` — MIME type, extension, and 10 MB size validation
- `POST /api/reports/export-csv` — Formula-safe CSV export generator

## Firebase Files

- `firebase-blueprint.json` — Entity & collection schema blueprint
- `firestore.rules` — Deployed hardened security rules enforcing RBAC, schema validation, PII isolation, and temporal integrity
- `firebase/firestore.indexes.json` — Composite index definitions
- `firebase/storage.rules` — Cloud Storage upload rules
- `firestore.rules.test.ts` — Dirty Dozen security rules test cases

## Getting Started

1. Sign in with **Google** on the login page.
2. As Admin, click **Load Sample School Data** on the Overview dashboard to initialize realistic CBSE/ICSE classes, students, teachers, courses, exams, and INR fee records in Cloud Firestore.
3. Optional: To enable Email/Password login in addition to Google Sign-In, open Firebase Console → **Authentication** → **Sign-in method** → enable **Email/Password**.
