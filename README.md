# WorkSphere HR Portal

A full-stack MERN (MongoDB, Express.js, React, Node.js) Employee Management & HR Portal built for **WorkSphere Technologies** to replace spreadsheets and disconnected HR tracking systems.

## Business Problem

WorkSphere Technologies previously managed employee records, attendance logs, and leave requests across spreadsheets. This portal centralizes HR operations with role-based access control, automated business rules, server-side search/pagination, and live database-driven dashboards.

## User Roles

- **Admin**: Full system access, company-wide dashboard, user/role management, department & employee management, attendance, leave approvals, holidays & announcements.
- **HR Manager**: Employee CRUD, department management, daily attendance tracking & CSV export, leave approval/rejection, HR dashboard.
- **Employee**: Personal dashboard, own profile, own attendance history, leave application & cancellation, leave balance tracking, holidays & notices.

## Key Features

- **JWT Authentication & Role-Based Authorization** (`admin`, `hr`, `employee`)
- **Ownership Checks**: Regular employees cannot view another employee's profile, salary, or attendance via API URL manipulation
- **Employee Directory**: Server-side search (name, ID, email, designation), multi-filter (department, employment type, status), sorting, and pagination
- **Department Management**: Employee count aggregation, active/inactive toggle, and protection against deleting departments with active employees
- **Attendance Module**: Check-in/check-out validation, automatic work-hour calculation, duplicate attendance prevention (unique employee + date), inactive employee block, and CSV export
- **Leave Management**: Leave balance tracking, day count calculation, overlapping leave detection, self-approval prevention, and approve/reject/cancel workflows
- **Role-Specific Dashboards**: Live MongoDB aggregations for headcount, department breakdown, today's attendance rate, and pending leaves
- **Holidays & Announcements**: Company holiday calendar and pinned HR notices

## Tech Stack

- **Frontend**: React 19, React Router, Axios, Lucide React, CSS3
- **Backend**: Node.js, Express.js, Mongoose, JWT, bcryptjs, dotenv, cors
- **Database**: MongoDB (`worksphere_hr`)

## Project Structure

```
worksphere-hr/
├── client/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── app.js
│   ├── server.js
│   └── package.json
└── README.md
```

## Setup & Running Locally

### 1. Environment Variables (`server/.env`)

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/worksphere_hr
JWT_SECRET=worksphere_hr_secret_key_2026_dev
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 2. Backend Setup & Seed Database

```bash
cd server
npm install
npm run seed
npm run dev
```

### 3. Frontend Setup

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Demo Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@worksphere.com` | `password123` |
| HR Manager | `hr@worksphere.com` | `password123` |
| Employee (EMP001) | `rahul@worksphere.com` | `password123` |

## API Endpoints

- **Auth**: `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me`, `PATCH /api/auth/change-password`
- **Users (Admin)**: `GET /api/users`, `PATCH /api/users/:id`
- **Employees**: `GET /api/employees`, `GET /api/employees/:id`, `POST /api/employees`, `PATCH /api/employees/:id`, `DELETE /api/employees/:id`
- **Departments**: `GET /api/departments`, `GET /api/departments/:id`, `POST /api/departments`, `PATCH /api/departments/:id`, `DELETE /api/departments/:id`
- **Attendance**: `GET /api/attendance`, `GET /api/attendance/:id`, `POST /api/attendance`, `PATCH /api/attendance/:id`, `GET /api/attendance/export`
- **Leaves**: `POST /api/leaves`, `GET /api/leaves/my`, `GET /api/leaves`, `GET /api/leaves/:id`, `PATCH /api/leaves/:id/approve`, `PATCH /api/leaves/:id/reject`, `PATCH /api/leaves/:id/cancel`
- **Dashboards**: `GET /api/dashboard/admin`, `GET /api/dashboard/hr`, `GET /api/dashboard/employee`
- **Portal**: `GET/POST/DELETE /api/portal/holidays`, `GET/POST/DELETE /api/portal/announcements`
