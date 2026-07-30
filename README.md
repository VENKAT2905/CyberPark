# CyberPark Browsing Center Management System

A comprehensive, full-stack web application tailored for managing internet cafes, browsing centers, and digital service hubs. CyberPark streamlines terminal sessions, direct service sales (printing, scanning, etc.), and daily revenue tracking into a single, intuitive dashboard.

## 🚀 Features

*   **Interactive Dashboard**: Real-time overview of active terminals, daily revenue, and quick access to core functions.
*   **Terminal Management**: Monitor, start, and end user browsing sessions across multiple PCs/terminals.
*   **Direct Services Billing**: Easily bill customers for instant services like B/W Printing, Color Printing, Scanning, and Document processing.
*   **Rate Plans & Settings**: Configure dynamic rate plans for browsing sessions and manage global settings like currency symbols.
*   **Financial Reporting**: 
    *   *Daily Register*: Track every transaction, session, and service sold throughout the day.
    *   *Collection Report*: Detailed breakdown of revenue by category (Browsing vs. Services) over custom date ranges.
*   **Secure Authentication**: Role-based access control with JWT authentication for administrative security.

## 🛠️ Tech Stack

**Frontend:**
*   React 19
*   Vite
*   Tailwind CSS (Styling)
*   React Router DOM (Navigation)
*   Lucide React (Icons)
*   Recharts (Data Visualization)
*   Sonner (Toast Notifications)

**Backend:**
*   Node.js & Express.js
*   Drizzle ORM
*   SQLite (`@libsql/client`)
*   JSON Web Tokens (JWT) & bcryptjs for Security

## 📦 Installation & Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Initialize/Push the Database Schema:**
   Ensure your local SQLite database is in sync with the Drizzle schema.
   ```bash
   npm run db:push
   ```

3. **Start the Development Server:**
   This boots up both the Vite frontend and the Express backend concurrently.
   ```bash
   npm run dev
   ```
   The application will be accessible at `http://localhost:3000`.

## 🏗️ Build for Production

1. **Compile Frontend & Backend:**
   ```bash
   npm run build
   ```
   *This compiles the React SPA into the `dist/` directory and bundles the Express server into `dist/server.cjs`.*

2. **Start the Production Server:**
   ```bash
   npm start
   ```

## 🗄️ Database Management

You can easily view and manage your SQLite database using Drizzle Studio:
```bash
npm run db:studio
```

## 🔒 Default Credentials (Development)
Upon the first startup, the backend automatically seeds a default admin user.
*   **Username:** admin
*   **Password:** admin123
*(Note: Be sure to change these credentials before deploying to a production environment.)*
