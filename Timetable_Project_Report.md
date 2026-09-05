# TimetablePro - Project Documentation Detailed Report

## 1. Project Overview
**TimetablePro** is a comprehensive full-stack application designed to automate the generation of schedules (timetables) for schools and colleges. It solves the manual, time-consuming process of mapping subjects, teachers, and time slots into a conflict-free, readable timetable. The application is built using the **MERN (MongoDB, Express.js, React/Vanilla JS, Node.js) Stack** architecture.

## 2. Technology Stack & Why We Used It

### A. Frontend (Client-side)
- **What is used:** HTML5, Modern CSS3 with Flexbox/Grid layouts, and Vanilla JavaScript (without any heavy framework like React for absolute simplicity and low overhead).
- **Why it is used:** 
  - Creates a lightweight, extremely fast User Interface.
  - No build steps or heavy dependencies are required. It loads instantly.
- **Benefits:** A clean, glass-morphism modern UI provides a premium user experience. Fallbacks using `localStorage` ensure data never gets lost even if the backend goes offline.

### B. Backend API (Server-side)
- **What is used:** Node.js with **Express.js** framework.
- **Why it is used:** Node.js executes JavaScript on the server, which means the same language (JS) is used on both client and server (Full-Stack JS). Express simplifies building RESTful APIs.
- **Benefits:** Fast response times, non-blocking asynchronous requests, and clean request-handling structures (Controllers, Middleware, Routes).

### C. Database
- **What is used:** **MongoDB** (A NoSQL Document Database) with **Mongoose** (Object Data Modeling library).
- **Why it is used:** 
  - Timetable data is deeply nested (Schools -> Classes -> Divisions -> Days -> Periods). A NoSQL JSON-like structure is perfect for storing this dynamically.
- **Benefits:** Flexible schema, extremely fast read/write operations for dynamic JSON arrays, and seamless integration with Node.js.

### D. Security & Authentication
- **What is used:** **JWT (JSON Web Tokens)** and **Bcrypt.js**.
- **Why it is used:** 
  - *Bcrypt* hashes the passwords before saving them into the database so that passwords are unreadable (security).
  - *JWT* provides stateless authentication, which keeps track of logged-in users securely without storing session IDs in the server.
- **Benefits:** Industry-standard security, protects unauthorized API access, and each user can solely see their own timetables.

## 3. Core Features Explained

**1. Secure Authentication (Login/Register):** 
Restricts app access to verified users. Your custom algorithms, saved data, and details are protected.

**2. Automated Timetable Generation Algorithm:**
The Javascript logic takes inputs like the number of classes, working days, break timings, list of teachers, and subject weights.
- It automatically creates "Divisions".
- It uses a shuffle approach to distribute subjects evenly across the week so a single subject isn't repeated excessively continuously.
- It inserts break periods correctly into the structure.

**3. Online / Offline Persistence (Hybrid Save):**
A unique feature inside this app:
- If the backend API & MongoDB are online, timetables are saved securely to the **Cloud Database**.
- If the server crashes or internet drops, it saves securely to the **Browser's Local Storage** internally. Once backend returns, it merges both effortlessly.

## 4. Why This Project is Impactful
Traditional timetable creation causes "clashes" (teachers assigned to two locations at once) and wastes administrative hours. This system reduces a multi-day administrative chore into a 30-second automated activity with zero friction and PDF/Print-ready outputs.

---
*Created dynamically for project demonstration.*
