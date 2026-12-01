# Telangana EV Charge & Route Slot Booking Portal ⚡

A complete, production-ready, full-stack, responsive web application built for the **Government of Telangana (TSREDCO)** to empower EV drivers across Hyderabad and Telangana to search charging stations, check live charger availability, plan highway routes, compare tariffs, book charging slots, make payments, receive digital booking passes with QR & OTP, and manage charging sessions. Includes separate role-based dashboards for **Customer**, **Admin**, and **Service Person / Station Head**.

---

## 🌟 Key Highlights & Architecture

- **Primary Theme Colors**: Emerald Green (`#10b981`) and Slate Dark (`#0f172a` / `#020617`).
- **Dark Mode & Light Mode**: Built-in toggle with persistent preference in `localStorage`.
- **Multi-Language Support (i18n)**: Instant live switching between **English**, **Telugu (తెలుగు)**, and **Hindi (हिंदी)** across navigation, buttons, forms, search fields, booking steps, alerts, dashboard labels, and notifications.
- **Interactive Map**: Powered by **Leaflet & OpenStreetMap** with custom status-colored pins and route polylines.
- **Real-Time Synchronization**: Full **WebSocket / Socket.IO** integration across Admin, Customer, and Service Person portals.
- **Role-Based Access Control (RBAC)**: Secure JWT authentication with separate permission tiers for Customer, TSREDCO Admin, and Station Head.

---

## 👥 Pre-Configured Test Accounts (Instant 1-Click Demo Access)

You can use the 1-click test login buttons in the login dialog or use these credentials:

| Role | Name | Email | Password | Assigned Scope |
| :--- | :--- | :--- | :--- | :--- |
| **Customer** | Ananya Sharma | `customer@gmail.com` | `Customer@123` | Personal EV Garage & Bookings |
| **Admin** | Srikanth Reddy (TSREDCO Director) | `admin@telanganaev.gov.in` | `Admin@123` | Full Statewide Control Center |
| **Station Head** | K. Ramesh Kumar | `service@telanganaev.gov.in` | `Service@123` | Assigned to TSSPDCL Gachibowli Hub |
| **Field Tech** | P. Venkat Rao | `service2@telanganaev.gov.in` | `Service@123` | Assigned to Tata Power Cyber Towers |

---

## 🚀 Key Modules & Capabilities

### 1. Welcome / Landing Page
- Heading: **"Welcome to EV Station Search"**
- Description: *"Find EV charging stations, check live charger availability, plan your route, compare tariffs, and book charging slots across Hyderabad and Telangana."*
- Prominent **"Search Station"** button.
- Role selection cards: Customer, Admin, Service Person.
- Quick navigation: Find Stations, Route Planner, Tariff Board, My Bookings, Support.
- 24/7 Helpline: **1800-425-0033**.

### 2. Customer Portal
- **Vehicle Garage**: Register, switch, and delete 2W, 3W, and 4W EVs (Tata Nexon EV, Ather 450X, Ola S1, MG ZS EV, etc.) with battery capacity (kWh), driving range (km), and connector type. Selected EV automatically filters compatible chargers!
- **Interactive Station Search & Map**:
  - Filter by Pincode, Area, Operator (TSSPDCL, Tata Power, Jio-bp pulse, Fortum, Zeon, Kazam, Statiq), Connector Type (CCS-II DC, Type-2 AC, LECCS, Bharat DC-001), 2W/3W/4W vehicle compatibility, and amenities.
  - Quick filters for 24/7 Security, Restrooms, Cafe / Food Court, Covered Parking, NH-44 Highway Access, and NH-65 Highway Access.
  - Sorting by Lowest Tariff (₹/kWh), Highest Rated (★), and Available Chargers Only.
- **Live Charger Availability Indicators**:
  - 🟢 **Green**: Available
  - 🔵 **Blue**: Reserved
  - 🟠 **Orange**: Charging
  - 🔴 **Red**: Faulty
  - ⚪ **Gray**: Offline
  - 🟡 **Yellow**: Under Maintenance
- **Smart Route Planner**:
  - Enter Start, Destination, and Current Battery SoC % (slider).
  - Pre-filled Telangana highway corridors (Hyderabad to Warangal NH-163, Hyderabad to Suryapet NH-65, Gachibowli to RGIA Airport NH-44, Kukatpally to LB Nagar).
  - Calculates trip distance and remaining range: $\text{Remaining Range} = (\text{SoC} / 100) \times \text{Vehicle Range}$.
  - If battery drops below 15% before reaching destination, alerts driver and recommends best mid-route 60kW DC charging stop!
- **Favourite Stations**: Heart icon toggle, dedicated Favourites view, prioritized at top of search results.
- **"Get Directions" Button**: Directly launches navigation route in Google Maps / OpenStreetMap with travel time and distance.
- **Station Reviews & 8-Dimensional Ratings**: Rate overall experience, cleanliness, safety, wait time, staff behaviour, charging speed, payment, and parking.
- **Smart Slot Booking & Suggestions**:
  - Suggestions for: *Cheapest Option*, *Fastest Charging*, *Top Rated Hub*, *Least Crowded*.
  - Off-Peak night discount (11:00 PM to 6:00 AM) automatically applied.
  - Peak surge hour pricing (6:00 PM to 10:00 PM).
  - Promo coupons: `TELANGANA_EV` (15% off), `NIGHT_CHARGE` (25% off), `WEEKEND_DRIVE` (10% off).
  - Mock UPI / Credit Card checkout.
  - Generated **Booking Pass** with Booking ID, Customer name, Station details, unique dynamic **QR Code**, and **4-digit start OTP**.
- **Cancellation & Rescheduling**:
  - Customer can cancel or reschedule anytime before slot.
  - Instant slot release -> triggers **Automated Waitlist Notification** to next in line!
  - Mock refund simulation with refund status record.
- **Session Controls**:
  - Start charging simulation via OTP / QR -> port turns orange (*Charging*).
  - Stop session & unplug -> port turns green (*Available*).
  - Automatic calculation of parking idle overstay fee if parked > 15 mins after slot end!

### 3. Global Station Tariff Board
- Dedicated **"Live Station Price Rates & Tariff Schedule"** accessible across portals.
- Displays Base rate, CCS-II DC rate, Type-2 AC rate, LECCS rate, Bharat DC-001 rate, Peak surge rate, Off-peak discounted rate, and idle penalty fee.
- **Permissions**:
  - *Customer*: Strictly read-only.
  - *Service Person*: Read-only for assigned station.
  - *Admin*: Full write access to adjust rates individually or apply bulk percentage adjustments (+5%, -10%, etc.). Updates immediately sync to customer search and checkout in real time!

### 4. Admin Portal (TSREDCO Control Center)
- **Live Network KPIs**: Total stations, active ports, faulty ports, total bookings, total revenue in ₹, total customers, service persons, open faults, repaired faults, overdue SLA faults, cancelled bookings, and waitlist queue.
- **Predictive Demand Heatmap**: Interactive zone demand visualization across Hyderabad (Gachibowli, HITEC City, Madhapur, Kukatpally, LB Nagar, Uppal, Banjara Hills, Shamshabad Airport).
- **Station Management**: Add, edit, activate, deactivate, or delete stations; individual port status overrides; assign Station Heads.
- **CSV Bulk Import & Export**:
  - Download blank CSV template.
  - Download sample filled CSV template.
  - Validate and ingest stations with detailed row summary.
  - Export filtered CSV reports for stations, bookings, and faults.
- **Fault Dispatch & SLA Countdown Timers**:
  - Dispatch faults with SLA countdown target (e.g. 4.0h).
  - Overdue faults automatically flagged in red and escalatable.
- **Critical Safety Telemetry**:
  - Monitor charger overheating, voltage surges, cable damage, and emergency stop trips.
- **Analytics Charts**: Recharts daily revenue, connector type distribution, station revenue leaders.
- **Audit Logs**: Government audit trail tracking who changed tariffs, dispatched faults, completed repairs, or updated roles.
- **Broadcast Notifications**: Push notifications to customers or service personnel.

### 5. Service Person / Station Head Portal
- Scoped strictly to assigned station(s).
- Live diagnostic view of all charging bays.
- Incoming fault alerts with live SLA countdown timers.
- **Fault Repair Workflow**:
  - Root cause selection: *Power Grid Outage, Connector Gun Damage, Network/OCPP Offline, Payment QR Issue, Overheating, Power Fluctuation, Cable Damage, Emergency Stop Activation*.
  - Technician diagnostic notes & proof photo upload.
  - Clicking *"Mark as Repaired / Operational"* stops the SLA timer, clears the alert, re-enables the port for bookings, and notifies Admin.
- **9-Point Weekly & Monthly Preventive Safety Checklist**:
  - Cable wear, earthing test (< 2 Ohms), cooling fan, emergency stop trip, payment QR display, connector cleanliness, OCPP latency, fire safety gear, and CCTV coverage.
- **Spare Parts Requisition**:
  - Request CCS-II cables, Type-2 guns, RFID modules, MCB surge protectors, cooling fans, etc., with urgency levels and status tracking.

---

## 🛠️ Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, Canvas Confetti.
- **Interactive Maps**: Leaflet, OpenStreetMap.
- **Charts & Visualizations**: Recharts.
- **Backend**: Node.js, Express, HTTP.
- **Real-Time Engine**: Socket.IO.
- **Database**: SQLite with foreign keys and WAL mode.
- **Authentication**: JSON Web Tokens (JWT) + bcryptjs password hashing.
- **Pass Generation**: Dynamic QR Code (`qrcode` library) + 4-digit cryptographic OTP PIN.

---

## 📦 Setup & Running Locally

### Prerequisites
- Node.js (v18 or higher)
- npm

### 1. Installation
Install server and client dependencies:
```bash
# Server
cd server
npm install

# Client
cd ../client
npm install
```

### 2. Run the Full-Stack Application
You can run the server directly (which serves the frontend build and APIs on port 5000):
```bash
# In the server folder:
node src/index.js
```
Open **[http://localhost:5000](http://localhost:5000)** in your browser!

### 3. Development Mode (Hot Reloading)
To run both backend and frontend development servers concurrently:
```bash
# Terminal 1: Backend API & WebSocket (Port 5000)
cd server
npm run dev

# Terminal 2: Frontend Vite Dev Server (Port 5173)
cd client
npm run dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser. Vite proxies `/api` and `/socket.io` to `http://localhost:5000`.

---

## 📡 REST API Endpoints Overview

| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Service health status | Public |
| `POST` | `/api/auth/register` | Register new customer | Public |
| `POST` | `/api/auth/login` | Login (Customer, Admin, Service Person) | Public |
| `GET` | `/api/auth/me` | Current user profile & vehicle garage | Bearer Token |
| `GET` | `/api/stations` | Search stations with filters | Public |
| `GET` | `/api/stations/:id` | Single station details, ports, and reviews | Public |
| `POST` | `/api/stations` | Create charging station | Admin |
| `PUT` | `/api/stations/:id` | Update charging station | Admin |
| `POST` | `/api/stations/:id/ports/:portId/status` | Update port status | Admin / Service |
| `POST` | `/api/stations/:id/favourite` | Toggle favourite station | Customer |
| `GET` | `/api/bookings` | User or Admin bookings list | Bearer Token |
| `POST` | `/api/bookings` | Book slot, mock payment & issue QR/OTP pass | Customer |
| `POST` | `/api/bookings/:id/cancel` | Cancel booking & bump waitlist | Customer / Admin |
| `POST` | `/api/bookings/:id/reschedule` | Reschedule booking date & time | Customer / Admin |
| `POST` | `/api/bookings/:id/session/start` | Simulate charging session start with OTP | Customer |
| `POST` | `/api/bookings/:id/session/stop` | Simulate session stop & calculate idle fee | Customer |
| `POST` | `/api/bookings/waitlist` | Join queue for full station | Customer |
| `GET` | `/api/tariffs` | Global station tariff board | Public |
| `PUT` | `/api/tariffs/:stationId` | Update single station tariff | Admin |
| `POST` | `/api/tariffs/bulk` | Bulk percentage tariff adjustment | Admin |
| `GET` | `/api/faults` | View faults with SLA countdowns | Admin / Service |
| `POST` | `/api/faults` | Dispatch new fault with SLA timer | Admin / Service |
| `PUT` | `/api/faults/:id/repair` | Mark fault repaired with root cause | Service / Admin |
| `GET` | `/api/maintenance/checklists` | List safety audit checklists | Bearer Token |
| `POST` | `/api/maintenance/checklists` | Submit 9-point safety checklist | Service / Admin |
| `GET` | `/api/maintenance/spare-parts` | Spare parts requests list | Bearer Token |
| `POST` | `/api/maintenance/spare-parts` | Requisition spare parts | Service / Admin |
| `GET` | `/api/admin/kpis` | Live network metrics | Admin |
| `GET` | `/api/admin/heatmap` | Hyderabad zone occupancy heatmap | Bearer Token |
| `GET` | `/api/admin/analytics` | Recharts usage & revenue metrics | Admin |
| `GET` | `/api/admin/ledger` | Transaction ledger | Admin |
| `POST` | `/api/admin/import-csv` | Bulk station CSV upload | Admin |
| `GET` | `/api/admin/export-csv/:entity` | Export stations, bookings, faults CSV | Admin |
| `GET` | `/api/admin/audit-logs` | Filterable government audit trail | Admin |
| `POST` | `/api/notifications/broadcast` | Broadcast in-app notification | Admin |

---

## 🏛️ Government Compliance & Disclaimer
Developed under the Green Mobility & EV Infrastructure guidelines of the **Government of Telangana**, managed by **TSREDCO** in collaboration with **TSSPDCL**.
