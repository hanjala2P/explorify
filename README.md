# Explorify — Hotel & Front-Desk Management Platform

Explorify is a React + Vite web application for managing user profiles, stays/rooms, wishlists, authentication, and front-desk earnings.

- **Live Demo:** https://explorify-64b2e.web.app

## Features

- **Authentication & Session Management:** Email/password login, OTP verification, Google Sign-In (Firebase), and automatic token refresh queue via a unified Axios client.
- **Profile & Avatar Updates:** Profile editing with client-side image validation (`JPG`, `PNG`, `WebP`, max 2MB), preview/reset support, optimistic UI sync, and detailed backend validation error formatting.
- **Rooms & Stays (React Query):** Cached queries and mutations for rooms, featured stays, room details, destinations, perks, and reviews.
- **Wishlist Sync:** LocalStorage-backed optimistic wishlist with backend synchronization.
- **Front-Desk Earnings (`EarningsTab`):** Summary cards for hand cash, walk-in assignments, confirmed bookings, and combined totals, plus a paginated **Hand Cash Ledger** with serial numbers (`#`) and formatted dates.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS / DaisyUI, Lucide Icons
- **Server State & Data Fetching:** TanStack Query, Axios, Fetch API
- **Auth:** Firebase Authentication + JWT (`accessToken` / `refreshToken`)
- **Hosting:** Firebase Hosting

## Project Structure (Key Modules)

- `src/api/axiosInstance.js` — Single Axios instance with `baseURL`, auth headers, `FormData` handling, and `401` refresh queue.
- `src/api/axiosClient.js` — Unified re-export/alias pointing to `axiosInstance`.
- `src/api/authApi.js` — Authentication endpoints.
- `src/api/userApi.js` — User listing, profile updates, multipart avatar upload fallbacks, and role updates.
- `src/context/AuthContext.jsx` — Auth state, session lifecycle, and profile update sync.
- `src/context/WishlistContext.jsx` — Optimistic wishlist state and API sync.
- `src/components/ProfileEditForm.jsx` — Profile edit form with file validation and error extraction.
- `src/hooks/useRooms.js` — React Query hooks for rooms, stays, reviews, destinations, and perks.
- `src/components/frontdesk/EarningsTab.jsx` — Revenue summary and paginated Hand Cash Ledger.

## Environment Variables

Create a `.env` file in the project root and configure:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
