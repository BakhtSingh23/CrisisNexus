# CrisisNexus — 2nd Project Review Presentation
### Slide-by-Slide Content (Ready to Copy into PPT)

---

---

## SLIDE 1: TITLE SLIDE

**Project Title:**  
**CrisisNexus — Real-Time Emergency Response Management System**

**Presented by:** Bakht Singh  
**Course:** B.Tech — Computer Science & Engineering  
**Technology Stack:** MERN (MongoDB, Express.js, React.js, Node.js)  
**Version:** 1.0.0  
**Guide:** [Your Guide's Name]  
**Institution:** [Your College Name]

---

---

## SLIDE 2: PROBLEM STATEMENT

### The Problem
- During emergencies (accidents, fires, cardiac arrests), coordination between **citizens, authorities, ambulances, and hospitals** is **slow and fragmented**
- Citizens have no single platform to report emergencies with **GPS location**
- Authorities manage incidents through **manual phone calls** — wasting critical minutes
- Ambulance dispatchers cannot see **real-time fleet positions** on a map
- Hospitals have **no way to broadcast** bed availability or receive pre-arrival patient alerts
- There is **no unified system** connecting all four stakeholders in real-time

### Why It Is Important
- **Every minute counts** in emergencies — delays directly increase fatalities
- India's emergency response time averages **20–30 minutes** vs. 8 minutes in developed countries
- A **centralized, real-time coordination system** can drastically reduce response times
- According to WHO, **50% of trauma deaths** could be prevented with faster emergency care

---

---

## SLIDE 3: PROPOSED SOLUTION

### System Overview
- **CrisisNexus** is a web-based real-time emergency response system that connects **4 types of users** through a unified platform:
  - **Citizens** — Report emergencies via GPS-enabled wizard
  - **Authorities** — Verify, dispatch, and coordinate from a live command center
  - **Paramedics** — Track assignments and stream ambulance GPS locations
  - **Hospitals** — Manage bed availability and receive pre-arrival alerts

### Key Objectives
- Enable **one-click incident reporting** with automatic GPS location capture
- Provide **real-time ambulance tracking** on interactive maps
- Implement **role-based dashboards** for each stakeholder type
- Support **instant communication** via Socket.IO WebSockets (no page refresh needed)
- Automate the **dispatch lifecycle**: reported → verified → dispatched → completed
- Allow hospitals to **manage beds/ICU** and receive incoming patient alerts
- Implement a **geospatial nearest-ambulance/hospital** finder using MongoDB

---

---

## SLIDE 4: TECHNOLOGY STACK

### Frontend
| Technology | Purpose |
|-----------|---------|
| **React 18** | UI component library (SPA) |
| **Vite** | Fast build tool & dev server |
| **React Router v6** | Client-side page navigation |
| **Axios** | HTTP API calls to backend |
| **Socket.IO Client** | Real-time WebSocket connection |
| **Leaflet + react-leaflet** | Interactive map with markers |
| **Recharts** | Dashboard analytics charts |

### Backend
| Technology | Purpose |
|-----------|---------|
| **Node.js** | JavaScript runtime for server |
| **Express.js** | REST API framework |
| **Socket.IO** | Real-time bidirectional events |
| **Mongoose** | MongoDB ODM (Object-Data Mapper) |
| **JWT (jsonwebtoken)** | Token-based authentication |
| **bcryptjs** | Password encryption |
| **dotenv** | Environment variable management |
| **morgan** | HTTP request logging |
| **cors** | Cross-Origin Resource Sharing |

### Database
| Technology | Purpose |
|-----------|---------|
| **MongoDB Atlas** | Cloud-hosted NoSQL database |
| **JSON File Fallback** | Local file storage for offline dev |

### Testing
| Technology | Purpose |
|-----------|---------|
| **Jest** | Test runner |
| **Supertest** | API integration testing |

### Why MERN Stack?
- **Full JavaScript** — One language for frontend, backend, and database queries
- **JSON everywhere** — React sends JSON, Express handles JSON, MongoDB stores JSON (BSON)
- **Real-time support** — Node.js event-driven architecture is ideal for Socket.IO
- **Scalable** — Non-blocking I/O handles many concurrent connections
- **Rich ecosystem** — npm has packages for everything needed (JWT, bcrypt, Leaflet, etc.)

---

---

## SLIDE 5: SYSTEM ARCHITECTURE

### Architecture Diagram
```
┌──────────────────────────────────────────────────────────┐
│                   FRONTEND (React + Vite)                 │
│  Login │ Dashboard │ Incident Reporting │ Map │ Settings  │
│                                                           │
│  Context Providers: Auth │ Socket │ Theme │ Notification  │
└──────┬──────────────────────────────────────┬─────────────┘
       │ REST API (HTTP/Axios)                │ WebSocket (Socket.IO)
       ▼                                      ▼
┌──────────────────────────────────────────────────────────┐
│                 BACKEND (Node.js + Express)                │
│                                                           │
│  Middleware:  CORS → JSON Parser → JWT Auth → Routes      │
│                                                           │
│  Routes:  /auth │ /incidents │ /ambulances │ /hospitals   │
│           /dispatches │ /contact                          │
│                                                           │
│  Controllers: authController │ incidentController │ ...   │
│                                                           │
│  Socket.IO Server:  Room-based events │ Auth middleware    │
│                                                           │
│  Models:  User │ Incident │ Ambulance │ Hospital │Dispatch│
└──────────────────────┬────────────────────────────────────┘
                       │ Mongoose ODM
                       ▼
              ┌─────────────────┐
              │  MongoDB Atlas   │
              │  (Cloud Database)│
              └─────────────────┘
```

### Request-Response Cycle
1. **User** performs an action in React UI (e.g., clicks "Report Emergency")
2. **Axios** sends an HTTP POST request with JWT token in header
3. **Express** receives request → passes through middleware chain:
   - `cors()` — allows cross-origin requests
   - `express.json()` — parses JSON body
   - `protect` middleware — verifies JWT token
   - `authorize('citizen')` — checks user role
4. **Controller** function executes business logic
5. **Mongoose Model** validates data and performs MongoDB CRUD operation
6. **Response** sent back as JSON to React
7. **Socket.IO** broadcasts real-time update to all relevant connected clients

### APIs & Middleware
- **75 REST API endpoints** across 6 route groups
- **5 middleware functions**: `protect`, `authorize`, `optionalAuth`, `checkOwnership`, `verifyAccountStatus`
- **Socket.IO**: 93 event types across 9 categories (connection, incident, ambulance, hospital, dispatch, room, user, notification, system)

---

---

## SLIDE 6: BACKEND IMPLEMENTATION

### File Structure
```
backend/
├── server.js              ← Entry point (304 lines)
├── db.js                  ← MongoDB connection (165 lines)
├── socket.js              ← Socket.IO server (813 lines)
├── constants/
│   └── socketEvents.js    ← 93 event name constants
├── controllers/
│   ├── authController.js       ← Authentication (239 lines)
│   ├── incidentController.js   ← Incident CRUD (562 lines)
│   ├── ambulanceController.js  ← Fleet management (558 lines)
│   ├── hospitalController.js   ← Hospital operations (756 lines)
│   ├── dispatchController.js   ← Dispatch coordination (347 lines)
│   └── contactController.js    ← Contact messages (100 lines)
├── models/
│   ├── User.js         ← 162 lines
│   ├── Incident.js     ← 344 lines
│   ├── Ambulance.js    ← 434 lines
│   ├── Hospital.js     ← 607 lines
│   └── Dispatch.js     ← 591 lines
├── routes/          ← 6 route files (75 endpoints)
├── middleware/      ← auth.js + errorHandler.js
├── utils/           ← socketEmitter, jsonDatabase, jsonUserDatabase
└── tests/           ← 40 test cases (1074 lines)
```

### API Routes Summary (75 Endpoints)
| Resource | Endpoints | Key Operations |
|----------|-----------|----------------|
| **Auth** (`/api/v1/auth`) | 8 | Register, Login, Logout, Get Profile, Update Password, Reset Password |
| **Incidents** (`/api/v1/incidents`) | 16 | Create, Get All, Get by ID, Verify, Dispatch, Complete, Cancel, Get Nearby, Get Active, Add Notes |
| **Ambulances** (`/api/v1/ambulances`) | 15 | Create, Get All, Update Location, Update Availability, Get Available, Get Nearest, Assign to Incident |
| **Hospitals** (`/api/v1/hospitals`) | 17 | Create, Get All, Update Beds, Update ICU, Update Readiness, Get Nearest, Admit/Discharge Patient |
| **Dispatches** (`/api/v1/dispatches`) | 16 | Create, Get All, Update Status, Assign Hospital, Complete, Cancel, Add Communication, Treatment Log |
| **Contact** (`/api/v1/contact`) | 3 | Submit Message, Get All Messages, Mark Read |

### Authentication Logic (authController.js)
- **Register:** Validate input → hash password (bcrypt, salt 12) → save to DB → return JWT
- **Login:** Find user by email/phone → compare password → return JWT (configurable expiry)
- **JWT Token:** Signed with `process.env.JWT_SECRET`, sent in response body
- **Route Protection:** `protect` middleware extracts JWT from `Authorization: Bearer <token>` header

### MongoDB CRUD Examples
- **Create:** `Incident.create({ incidentType, severityLevel, location, reportedBy })`
- **Read:** `Incident.find({ status: 'reported' }).populate('reportedBy', 'name email')`
- **Update:** `Ambulance.findByIdAndUpdate(id, { availabilityStatus: 'busy' }, { new: true })`
- **Delete:** `Incident.findByIdAndDelete(id)`
- **Geospatial:** `Ambulance.find({ currentLocation: { $nearSphere: { $geometry: { type: 'Point', coordinates: [lon, lat] } } } })`

---

---

## SLIDE 7: DATABASE DESIGN

### Collections (5 Collections)
| Collection | Documents | Key Fields |
|-----------|-----------|------------|
| **users** | User accounts | name, email, phone, password (hashed), role, accountStatus |
| **incidents** | Emergency reports | incidentType, severityLevel, location (GeoJSON), status, reportedBy |
| **ambulances** | Fleet vehicles | vehicleIdentifier, currentLocation (GeoJSON), availabilityStatus, assignedIncident |
| **hospitals** | Hospital records | name, location, availableBeds, totalBeds, icuBeds, readinessStatus, specializations |
| **dispatches** | Dispatch records | incident (ref), ambulance (ref), hospital (ref), dispatchStatus, responseMetrics |

### Schema Relationships
```
User (1) ──reports──→ (N) Incident
Incident (1) ←──assigned──→ (1) Ambulance
Incident (1) ←──linked──→ (1) Dispatch
Dispatch (1) ──uses──→ (1) Ambulance
Dispatch (1) ──targets──→ (1) Hospital
Hospital (1) ──administered by──→ (1) User
Ambulance (1) ──crewed by──→ (N) User (paramedics)
```

### Sample Document — Incident
```json
{
  "_id": "ObjectId('...')",
  "incidentType": "road_accident",
  "severityLevel": "critical",
  "location": {
    "type": "Point",
    "coordinates": [82.2475, 16.9891],
    "address": "NH-16, Kakinada, AP"
  },
  "status": "dispatched",
  "reportedBy": "ObjectId('user_id')",
  "assignedAmbulance": "ObjectId('ambulance_id')",
  "victimCount": 3,
  "description": "Multi-vehicle collision on national highway",
  "statusHistory": [
    { "status": "reported", "timestamp": "2026-02-28T10:00:00Z" },
    { "status": "verified", "timestamp": "2026-02-28T10:02:00Z" },
    { "status": "dispatched", "timestamp": "2026-02-28T10:03:00Z" }
  ],
  "createdAt": "2026-02-28T10:00:00Z"
}
```

### Key Database Features
- **GeoJSON 2dsphere indexes** on Incident, Ambulance, Hospital — enables `$nearSphere` geospatial queries
- **Compound indexes** for performance: `{ status: 1, severityLevel: 1 }`, `{ dispatchStatus: 1, priority: 1 }`
- **Pre-save hooks** — auto-hash passwords, auto-track status history with timestamps
- **Virtual fields** — `latitude`, `longitude`, `isActive` computed from stored data
- **Referential integrity** — ObjectId references with `populate()` for joins

---

---

## SLIDE 8: FRONTEND IMPLEMENTATION

### File Structure
```
frontend/src/
├── main.jsx                    ← Entry point
├── App.jsx                     ← Root component + all routes (183 lines)
├── config/routes.js            ← Centralized route + RBAC config
├── context/                    ← 5 React Context providers
│   ├── AuthContext.jsx         ← Auth state (user, token, login/register)
│   ├── SocketContext.jsx       ← Socket.IO connection + 10 custom hooks
│   ├── ThemeContext.jsx        ← Dark/Light mode toggle
│   ├── NotificationContext.jsx ← Toast notifications
│   └── AppStateContext.jsx     ← Loading, errors, network status
├── pages/                      ← 12 page components
│   ├── Login.jsx / Register.jsx
│   ├── Dashboard.jsx           ← Analytics with animated counters + charts
│   ├── IncidentReporting.jsx   ← 4-step reporting wizard
│   ├── AuthorityDashboard.jsx  ← Command center (669 lines)
│   ├── HospitalDashboard.jsx   ← Hospital operations
│   ├── AmbulanceDashboard.jsx  ← Fleet tracking
│   ├── Reports.jsx / Settings.jsx / ContactUs.jsx
│   └── RoleDashboards.jsx      ← 4 role-specific dashboards
├── components/                 ← 20 reusable components
│   ├── MapView.jsx             ← Leaflet interactive map
│   ├── AmbulanceDispatch.jsx   ← Dispatch form
│   ├── BedAvailability.jsx     ← Hospital bed management
│   ├── IncidentDetailModal.jsx ← Incident details + actions
│   ├── VerificationForm.jsx    ← Incident verification
│   └── ... (Layout, Button, Card, Modal, etc.)
├── services/                   ← 13 API + Socket service files
├── hooks/                      ← 3 custom hook files
├── utils/                      ← 4 utility files
└── styles/                     ← 5 CSS files (~5,200 lines)
```

### React Components — Key Pages
| Page | Lines | Features |
|------|-------|----------|
| **Login.jsx** | 190 | Email/password form, role selector, animated particles, demo credentials |
| **IncidentReporting.jsx** | 554 | 4-step wizard (Type → Severity → Location → Details), GPS auto-detect, real-time status tracking after submission |
| **AuthorityDashboard.jsx** | 669 | Stats grid, filters, live map with incidents + ambulances, incident list, verify/dispatch modals, Socket.IO live updates |
| **HospitalDashboard.jsx** | 500 | Pre-arrival alerts, ambulance ETA, bed/ICU management, readiness status, map, timeline |
| **AmbulanceDashboard.jsx** | 350 | Live fleet map with GPS tracking, ambulance list, detail modal, status indicators |
| **Dashboard.jsx** | 200 | Animated stat cards (useCountUp), Recharts area chart, role-based redirect |

### Routing (React Router v6)
- **Public Routes:** `/login`, `/register`
- **Protected Routes (all roles):** `/dashboard`, `/incidents`, `/reports`, `/settings`, `/contact`
- **Role-Restricted Routes:** `/authority-dashboard` (authority only), `/ambulances` (authority, paramedic), `/hospitals` (authority, hospital)
- **Protection:** `ProtectedRoute` component checks `useAuth()` → redirects to `/login` if unauthenticated
- **Role Guard:** `RoleProtectedRoute` component checks `user.role` against allowed roles

### State Management (React Context API — No Redux)
| Context | State Managed |
|---------|---------------|
| `AuthContext` | `user`, `token`, `isAuthenticated`, `login()`, `register()`, `logout()` |
| `SocketContext` | Socket connection, 10+ subscription hooks (`useIncidentUpdates`, `useAmbulanceUpdates`, etc.) |
| `ThemeContext` | `theme` (dark/light), `toggleTheme()` |
| `NotificationContext` | Toast notifications array, `addNotification()`, auto-dismiss |
| `AppStateContext` | Loading states, error tracking, network online/offline, retry queue |

### API Integration
- **Primary HTTP Client:** `apiClient.js` — Axios instance with JWT auto-attach, retry logic (3 attempts), error classification
- **6 API Service files:** `authApiService`, `incidentApiService`, `ambulanceApiService`, `hospitalApiService`, `dispatchApiService`, `authorityService`
- **Custom Hooks:** `useIncidents()`, `useCreateIncident()`, `useHospitals()`, `useAmbulances()` — wrap API calls with loading/error state

### UI Features
- **Dark/Light Theme** — CSS custom properties (~80 variables), persisted to localStorage
- **Interactive Maps** — Leaflet with color-coded markers (severity/status), live ambulance animation
- **Responsive Design** — CSS breakpoints for mobile/tablet, collapsible sidebar
- **Toast Notifications** — Auto-dismissing success/error messages
- **Loading States** — Spinners, skeleton loaders, fullscreen overlay
- **Network Status** — Online/offline indicator with retry on reconnection

---

---

## SLIDE 9: AUTHENTICATION & AUTHORIZATION

### Login/Registration Flow
```
REGISTRATION:
User fills form → Client validates (email regex, password ≥ 8 chars)
→ POST /api/v1/auth/register
→ Server validates → bcrypt.hash(password, salt=12)
→ Save user to MongoDB → Generate JWT → Return token + user object
→ Frontend stores token in localStorage → Redirect to dashboard

LOGIN:
User enters email + password → POST /api/v1/auth/login
→ Server finds user by email → bcrypt.compare(password, hash)
→ If match → Generate JWT → Return token + user
→ Frontend stores token → Socket.IO connects with token → Dashboard loads
```

### JWT Token Handling
- **Generation:** `jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' })`
- **Storage:** `localStorage.setItem('token', token)`
- **Transmission:** Every API request includes `Authorization: Bearer <token>` header (via Axios interceptor)
- **Verification:** `jwt.verify(token, process.env.JWT_SECRET)` in `protect` middleware
- **Socket.IO Auth:** Token sent via `socket.handshake.auth.token` on WebSocket connection

### Role-Based Access Control (RBAC) — 4 Roles
| Role | Can Do | Dashboard |
|------|--------|-----------|
| **Citizen** | Report incidents, view own incidents, contact | General Dashboard |
| **Authority** | Verify, dispatch, manage all incidents, ambulances, hospitals | Authority Command Center |
| **Paramedic** | Track assignments, update ambulance location/status | Ambulance Dashboard |
| **Hospital** | Manage beds/ICU, update readiness, receive pre-arrival alerts | Hospital Dashboard |

### Authorization Implementation
```javascript
// Route-level role check (ambulanceRoutes.js)
router.post('/', protect, authorize('authority'), createAmbulance);

// Middleware implementation (auth.js)
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized for this action' });
    }
    next();
  };
};
```

### Security Measures
- **Password Hashing:** bcrypt with salt cost 12 (industry standard)
- **Password hidden in queries:** `select: false` on password field — never returned in GET responses
- **Token Expiry:** JWT tokens expire after configurable period (default 7 days)
- **Account Status Check:** Suspended/inactive accounts are blocked even with valid tokens
- **Post-change invalidation:** Password changes invalidate all old tokens via `changedPasswordAfter()`
- **Input Validation:** Mongoose schema validators + controller-level validation
- **CORS:** Whitelisted origins only
- **HTTP-only considerations:** Token in header (not cookie) prevents CSRF

---

---

## SLIDE 10: MODULE EXPLANATION

### Module 1: Authentication Module
| Property | Detail |
|----------|--------|
| **Files** | `authController.js`, `auth.js` (middleware), `User.js` (model), `authService.js` (frontend) |
| **Purpose** | User registration, login, token management, role-based access |
| **How it works** | Register → hash password → save → JWT. Login → verify password → JWT. Every request checks JWT via `protect` middleware |
| **Technologies** | JWT, bcryptjs, Mongoose |
| **Status** | ✅ **Completed** |

### Module 2: Incident Management Module
| Property | Detail |
|----------|--------|
| **Files** | `incidentController.js`, `Incident.js`, `incidentRoutes.js`, `IncidentReporting.jsx`, `incidentService.js`, `incidentApiService.js` |
| **Purpose** | Full incident lifecycle — report, verify, dispatch, complete, cancel |
| **How it works** | Citizen reports via 4-step wizard → saved to MongoDB → Socket.IO broadcasts to authority dashboard → authority verifies/dispatches → status tracked in real-time |
| **Technologies** | Mongoose (GeoJSON, 2dsphere index), Socket.IO, React (multi-step form), Leaflet |
| **Status** | ✅ **Completed** |

### Module 3: Ambulance Fleet Module
| Property | Detail |
|----------|--------|
| **Files** | `ambulanceController.js`, `Ambulance.js`, `ambulanceRoutes.js`, `AmbulanceDashboard.jsx`, `ambulanceApiService.js` |
| **Purpose** | Ambulance CRUD, GPS tracking, availability, nearest-ambulance finder, assignment |
| **How it works** | Ambulances stream GPS via Socket.IO → map markers move in real-time → authority finds nearest available → assigns to incident → status changes to "busy" |
| **Technologies** | MongoDB geospatial ($nearSphere), Socket.IO location streaming, Leaflet (live markers) |
| **Status** | ✅ **Completed** |

### Module 4: Hospital Management Module
| Property | Detail |
|----------|--------|
| **Files** | `hospitalController.js`, `Hospital.js`, `hospitalRoutes.js`, `HospitalDashboard.jsx`, `hospitalService.js`, `BedAvailability.jsx`, `HospitalReadiness.jsx`, `PreArrivalAlerts.jsx`, `AmbulanceETA.jsx` |
| **Purpose** | Hospital bed/ICU tracking, readiness status, patient admission/discharge, pre-arrival alerts, nearest hospital finder |
| **How it works** | Hospital staff updates bed count → Socket.IO broadcasts → authority sees updated capacity on map → ambulance directed to best hospital → hospital receives pre-arrival alert with patient info |
| **Technologies** | MongoDB geospatial, Socket.IO, React components for bed management |
| **Status** | ✅ **Completed** |

### Module 5: Dispatch Coordination Module
| Property | Detail |
|----------|--------|
| **Files** | `dispatchController.js`, `Dispatch.js`, `dispatchRoutes.js`, `AmbulanceDispatch.jsx`, `dispatchApiService.js` |
| **Purpose** | Links incident + ambulance + hospital, tracks the entire dispatch journey with 8 status stages |
| **How it works** | Authority creates dispatch → ambulance marked busy → incident marked dispatched → status progresses (acknowledged → enroute → arrived → departed → hospital → completed) → response time metrics calculated |
| **Technologies** | Mongoose (refs/populate), Express |
| **Status** | ✅ **Completed** |

### Module 6: Real-Time Communication Module
| Property | Detail |
|----------|--------|
| **Files** | `socket.js` (813 lines), `socketEvents.js` (282 lines), `socketEmitter.js` (745 lines), `socketService.js` (frontend, 608 lines), `SocketContext.jsx` (424 lines) |
| **Purpose** | Bidirectional real-time updates — incident broadcasts, ambulance GPS streaming, hospital bed updates, dispatch notifications |
| **How it works** | Client connects Socket.IO with JWT → assigned to role-based rooms → events broadcast to relevant rooms only → React hooks subscribe to events → UI updates immediately without page refresh |
| **Technologies** | Socket.IO, JWT auth on WebSocket, Room-based routing |
| **Status** | ✅ **Completed** |

### Module 7: Map & Geolocation Module
| Property | Detail |
|----------|--------|
| **Files** | `MapView.jsx`, dashboard pages, Mongoose models (GeoJSON schemas) |
| **Purpose** | Interactive map with color-coded markers for incidents, ambulances, hospitals + user GPS tracking |
| **How it works** | Leaflet renders map → custom colored circle markers by severity/status → user geolocation via HTML5 API → smooth animation for moving ambulance markers → click-to-view details |
| **Technologies** | Leaflet, react-leaflet, HTML5 Geolocation API, MongoDB 2dsphere |
| **Status** | ✅ **Completed** |

### Module 8: Contact & Support Module
| Property | Detail |
|----------|--------|
| **Files** | `contactController.js`, `contactRoutes.js`, `ContactUs.jsx`, `contactMessages.json` |
| **Purpose** | Contact form submission, emergency contacts directory |
| **How it works** | User submits message → saved to JSON file → authorities can view and mark as read |
| **Technologies** | Node.js `fs` module, Express |
| **Status** | ✅ **Completed** |

---

---

## SLIDE 11: DATA FLOW EXPLANATION

### Step-by-Step Flow: "Citizen Reports Emergency → Ambulance Arrives"

```
STEP 1: CITIZEN REPORTS
  Citizen opens IncidentReporting.jsx
  ├─ Selects incident type (e.g., Road Accident)
  ├─ Selects severity (e.g., Critical)
  ├─ Browser auto-detects GPS coordinates
  ├─ Adds description + victim count
  └─ Clicks "Report Emergency"

STEP 2: API REQUEST
  Frontend: incidentService.reportIncident(data)
  ├─ Axios POST → /api/v1/incidents
  ├─ Header: Authorization: Bearer <JWT_TOKEN>
  └─ Body: { incidentType, severityLevel, location, description, ... }

STEP 3: BACKEND PROCESSING
  Express middleware chain:
  ├─ cors() → express.json() → protect (verify JWT) → authorize
  └─ incidentController.createIncident()
      ├─ Validates all fields
      ├─ Incident.create() → MongoDB saves document
      └─ socketEmitter.emitIncidentCreated()
          ├─ Broadcasts to "authority_dashboard" room
          └─ Broadcasts to "paramedic_network" room

STEP 4: REAL-TIME BROADCAST
  All connected authorities see new incident INSTANTLY
  ├─ AuthorityDashboard.jsx receives socket event
  ├─ New incident appears on live map (red marker for critical)
  └─ Incident list updates with new entry

STEP 5: AUTHORITY VERIFIES
  Authority clicks incident → IncidentDetailModal opens
  ├─ Reviews details → clicks "Verify"
  ├─ VerificationForm → sets priority + notes
  └─ PUT /api/v1/incidents/:id/verify
      ├─ Status: "reported" → "verified"
      └─ Socket broadcasts "incident_verified"

STEP 6: AUTHORITY DISPATCHES AMBULANCE
  Authority clicks "Dispatch" → AmbulanceDispatch form
  ├─ Selects nearest available ambulance from dropdown
  ├─ POST /api/v1/dispatches (creates dispatch record)
  └─ Backend:
      ├─ Ambulance status → "busy"
      ├─ Incident status → "dispatched"
      └─ Socket broadcasts dispatch event

STEP 7: AMBULANCE RESPONDS
  Paramedic sees assignment on AmbulanceDashboard
  ├─ Ambulance GPS streams every few seconds via Socket.IO
  ├─ socket.js receives ambulance_location_streaming event
  ├─ Updates Ambulance document in MongoDB
  └─ socketEmitter broadcasts to authority + incident room
      → Map markers move in real-time

STEP 8: HOSPITAL PREPARES
  Hospital receives pre-arrival alert via Socket.IO
  ├─ HospitalDashboard shows incoming patient info
  ├─ Staff checks bed availability
  └─ Adjusts readiness status if needed

STEP 9: COMPLETION
  Paramedic delivers patient → PUT /api/v1/dispatches/:id/complete
  ├─ Dispatch status → "completed"
  ├─ Ambulance status → "available"
  ├─ Incident status → "completed"
  ├─ Response time metrics auto-calculated
  └─ Socket broadcasts completion to all rooms
```

---

---

## SLIDE 12: FEATURES IMPLEMENTED (60%+ Completion Proof)

### ✅ Fully Working Features

**Authentication & User Management**
- ✅ User Registration with role selection (citizen/authority/paramedic/hospital)
- ✅ Secure Login with JWT token authentication
- ✅ Password encryption using bcrypt (salt cost 12)
- ✅ Role-based access control on all 75 API endpoints
- ✅ Profile management (update name, email, password)
- ✅ Logout with token clearance
- ✅ Demo mode fallback when backend is unavailable

**Incident Management**
- ✅ 4-step incident reporting wizard with 10 incident types
- ✅ GPS auto-detection for incident location
- ✅ Severity classification (critical / high / medium / low)
- ✅ Full lifecycle: reported → verified → dispatched → in_progress → completed/cancelled
- ✅ Real-time incident status tracking after submission
- ✅ Incident notes and status history
- ✅ Geospatial nearby incidents query
- ✅ Filtering by status, severity, type with pagination

**Ambulance Fleet**
- ✅ Ambulance CRUD with vehicle identifier validation
- ✅ Real-time GPS location streaming via Socket.IO
- ✅ Availability status management (available/busy/offline/maintenance)
- ✅ Nearest ambulance finder using MongoDB geospatial queries
- ✅ Assignment to incidents with auto status change
- ✅ Equipment and fuel tracking

**Hospital Management**
- ✅ Hospital CRUD with bed/ICU capacity
- ✅ Real-time bed availability updates with Socket.IO
- ✅ ICU bed management (separate tracking)
- ✅ Readiness status (ready/limited/overloaded/closed)
- ✅ Patient admission and discharge
- ✅ Pre-arrival alert system for incoming patients
- ✅ Nearest hospital finder with specialization filter
- ✅ Occupancy rate calculation and statistics

**Dispatch Coordination**
- ✅ Dispatch creation linking incident + ambulance + hospital
- ✅ 8-stage lifecycle tracking with timestamps
- ✅ Communication log between authority and paramedic
- ✅ Treatment recording by paramedics
- ✅ Response time metrics calculation
- ✅ Active dispatch monitoring

**Real-Time Features**
- ✅ Socket.IO with JWT authentication on WebSocket
- ✅ Role-based room system (authority_dashboard, ambulance_network, hospital_network, etc.)
- ✅ 93 socket event types across 9 categories
- ✅ Ambulance location streaming with live map markers
- ✅ Instant incident/dispatch/hospital notifications

**UI/UX**
- ✅ 4 role-specific dashboards with unique functionality
- ✅ Interactive Leaflet maps with color-coded markers
- ✅ Dark/Light theme with 80+ CSS variables
- ✅ Responsive design (sidebar, mobile breakpoints)
- ✅ Animated stat counters (requestAnimationFrame)
- ✅ Recharts analytics with 12-month trend data
- ✅ Toast notification system
- ✅ Loading spinners, skeleton loaders, error boundaries

**Backend Resilience**
- ✅ MongoDB Atlas with JSON file fallback
- ✅ Comprehensive error handling (Mongoose, JWT, validation errors)
- ✅ API retry logic (3 attempts with 1s delay)
- ✅ Graceful server shutdown (SIGTERM/SIGINT)
- ✅ 40 automated integration tests (Jest + Supertest)

### Screens Implemented (12 Pages)
1. Login Page  
2. Registration Page  
3. Main Analytics Dashboard  
4. Incident Reporting (4-step Wizard)  
5. Authority Command Center Dashboard  
6. Hospital Operations Dashboard  
7. Ambulance Tracking Dashboard  
8. Reports Page (My Incidents)  
9. Settings (Profile/Notifications/Preferences/Security)  
10. Contact Us (Emergency Directory + Form)  
11. Hospital Management  
12. Role-Specific Dashboards (Citizen/Authority/Paramedic/Hospital)

---

---

## SLIDE 13: DEMO EXPLANATION

### What I Will Show in Live Demo

**Demo Flow 1: User Registration & Login (2 min)**
- Register a new citizen account → show form validation
- Login with credentials → JWT token received → dashboard loads
- Show role-based sidebar navigation

**Demo Flow 2: Citizen Reports an Emergency (3 min)**
- Navigate to Incident Reporting
- Step through the 4-step wizard:
  - Select "Road Accident" type
  - Set severity to "Critical"
  - Show GPS auto-detection of location
  - Add victim count and description
- Submit → show confirmation screen with live status tracker

**Demo Flow 3: Authority Command Center (3 min)**
- Login as Authority user
- Show new incident appearing in real-time on live map (red marker)
- Open Incident Detail Modal → review information
- Click Verify → fill VerificationForm with priority and notes
- Click Dispatch → select nearest available ambulance
- Show incident status changing to "dispatched"

**Demo Flow 4: Ambulance Tracking (2 min)**
- Show ambulance markers on live map
- Demonstrate ambulance status changes (available → busy)
- Show ambulance detail modal with vehicle info

**Demo Flow 5: Hospital Dashboard (2 min)**
- Login as Hospital user
- Show bed availability management (admit/discharge patient)
- Show readiness status change
- Show pre-arrival alert for incoming patient

**Demo Flow 6: Real-Time Updates (1 min)**
- Open two browser windows (authority + citizen)
- Report incident from citizen → show it appear instantly on authority dashboard
- Demonstrate Socket.IO broadcasting in action

**Demo Flow 7: Theme & Settings (1 min)**
- Toggle dark/light theme
- Show settings page (profile, notifications, preferences)

---

---

## SLIDE 14: CHALLENGES FACED

### Technical Challenges

**1. Socket.IO + JWT Authentication Integration**
- **Challenge:** WebSocket connections need authentication, but standard HTTP middleware doesn't apply
- **Solution:** Implemented Socket.IO middleware (`io.use()`) that extracts JWT from `socket.handshake.auth.token` and verifies before allowing connection
- **File:** `socket.js` (lines 130–210)

**2. Real-Time GPS Location Streaming**
- **Challenge:** Streaming ambulance GPS coordinates every few seconds without overwhelming the server or database
- **Solution:** Used Socket.IO event-based streaming instead of HTTP polling; updates MongoDB document only on significant location changes
- **File:** `socket.js` (lines 480–570)

**3. MongoDB Geospatial Queries**
- **Challenge:** Finding nearest ambulances/hospitals required understanding GeoJSON format and 2dsphere indexes
- **Solution:** Stored coordinates as GeoJSON `Point` type, created `2dsphere` indexes, used `$nearSphere` operator
- **File:** `Ambulance.js`, `Hospital.js`, `Incident.js` (geospatial indexes and queries)

**4. Role-Based Access Control Across Frontend & Backend**
- **Challenge:** Ensuring 4 different roles see different UIs and cannot access unauthorized APIs
- **Solution:** Backend: `authorize(...roles)` middleware on every route. Frontend: `RoleProtectedRoute` component + `ROLE_NAVIGATION` config for dynamic sidebar
- **Files:** `auth.js`, `ProtectedRoute.jsx`, `routes.js`

**5. Database Connection Fallback**
- **Challenge:** MongoDB Atlas requires internet; development/demo often offline
- **Solution:** Built JSON file-based database fallback (`jsonDatabase.js`, `jsonUserDatabase.js`) that activates automatically when MongoDB is unavailable
- **Files:** `server.js` (fallback logic), `utils/jsonDatabase.js`, `utils/jsonUserDatabase.js`

**6. Complex Dispatch Lifecycle**
- **Challenge:** Managing 8 status stages with proper validation, timestamps, and side effects (ambulance status changes, incident updates)
- **Solution:** Pre-save Mongoose hooks for auto-timestamping + controller logic that atomically updates related documents (ambulance, incident) on each status change
- **Files:** `Dispatch.js`, `dispatchController.js`

**7. React State Management Without Redux**
- **Challenge:** Managing auth, socket, theme, notifications, and app state across 20+ components without a state library
- **Solution:** Used 5 React Context providers with custom hooks — simpler than Redux for this project's scale
- **Files:** All 5 context files in `frontend/src/context/`

---

---

## SLIDE 15: FUTURE ENHANCEMENTS

### Scalability Improvements
- **Redis Adapter** for Socket.IO — enable horizontal scaling across multiple server instances
- **Database Sharding** — partition MongoDB collections for high-volume data
- **CDN Integration** — serve static frontend assets via CDN for faster global access
- **Load Balancing** — deploy behind Nginx/AWS ALB for traffic distribution
- **Microservices** — split monolithic backend into separate services (auth, incidents, ambulances)

### Security Improvements
- **Helmet.js** — add HTTP security headers (dependency already installed, needs configuration)
- **Rate Limiting** — prevent API abuse with `express-rate-limit`
- **Refresh Token Rotation** — short-lived access tokens + long-lived refresh tokens
- **Email Verification** — verify email address during registration
- **Two-Factor Authentication (2FA)** — OTP via SMS/email for sensitive operations
- **Input Sanitization** — add `express-mongo-sanitize` to prevent NoSQL injection

### Additional Features
- **Push Notifications** — FCM / Web Push for mobile/offline users
- **Auto-Dispatch Algorithm** — automatically assign nearest ambulance based on severity + proximity + vehicle type
- **Route Optimization** — integrate Google Maps API for turn-by-turn ambulance navigation
- **Mobile App** — React Native version for on-field paramedics and citizens
- **Analytics Dashboard** — response time heatmaps, incident density visualization, performance KPIs
- **Multi-language Support (i18n)** — Hindi, Telugu, and regional language support
- **Voice-based Reporting** — integrate speech-to-text for hands-free incident reporting
- **AI Severity Prediction** — ML model to auto-classify incident severity from description text
- **Audit Logging** — track all user actions for compliance and review
- **PWA Support** — Progressive Web App for offline access and mobile home screen install

---

---

## SLIDE 16: CONCLUSION

### Project Summary
- Built a **fully functional Real-Time Emergency Response Management System** using the **MERN stack**
- Implements **4 role-specific dashboards** serving citizens, authorities, paramedics, and hospitals
- Features **75 REST API endpoints**, **93 real-time socket events**, and **5 database collections**
- Total codebase: **~25,000+ lines of code** across **72+ files**

### Key Achievements
- ✅ Complete **authentication system** with JWT + bcrypt + RBAC (4 roles)
- ✅ **Real-time communication** via Socket.IO with role-based room system
- ✅ **Interactive map** using Leaflet with live ambulance GPS tracking
- ✅ **MongoDB geospatial queries** for finding nearest ambulances/hospitals
- ✅ **Full incident lifecycle** from reporting to completion
- ✅ **Hospital bed management** with pre-arrival patient alerts
- ✅ **Dark/light theme** system with 80+ CSS variables
- ✅ **40 automated tests** covering the entire API
- ✅ **Database fallback** system for offline development

### Learning Outcomes
- Learned to design and implement a **full-stack MERN application** from scratch
- Gained experience with **Socket.IO WebSockets** for real-time bidirectional communication
- Understood **JWT authentication** and role-based authorization in production
- Mastered **MongoDB geospatial queries** (GeoJSON, 2dsphere indexes)
- Learned **React Context API** as an alternative to Redux for state management
- Practiced **RESTful API design** with proper versioning, error handling, and pagination
- Gained experience with **Leaflet maps** integration in React
- Understood **database schema design** with relationships and referential integrity

---

---

## SLIDE 17: POSSIBLE REVIEWER QUESTIONS & ANSWERS

### Technical Questions

**Q1: What is the MERN stack?**
> MERN stands for **MongoDB** (NoSQL database), **Express.js** (backend framework), **React.js** (frontend library), **Node.js** (runtime). All four use JavaScript, enabling full-stack development with one language.

**Q2: How does real-time communication work in your project?**
> We use **Socket.IO**, a library that provides bidirectional event-based communication over WebSockets. When a controller updates data (e.g., ambulance location), it calls `socketEmitter` to broadcast the change to all connected clients in relevant "rooms". React components subscribe to these events using custom hooks like `useIncidentUpdates()`, so the UI updates instantly without page refresh.

**Q3: How does the nearest ambulance function work?**
> We store ambulance locations as **GeoJSON Point** objects and create a `2dsphere` index. MongoDB's `$nearSphere` operator finds ambulances nearest to the incident coordinates. The query filters for `availabilityStatus: 'available'` to only return free ambulances.

**Q4: What happens if MongoDB goes down?**
> The `server.js` has a **try-catch fallback**. If MongoDB connection fails, it activates `jsonDatabase.js` and `jsonUserDatabase.js` — file-based storage systems that read/write to JSON files in the `data/` folder. The entire system continues working, just with file-based persistence instead.

**Q5: Can you explain the incident lifecycle?**
> An incident goes through 6 stages: **reported** (citizen submits) → **verified** (authority confirms) → **dispatched** (ambulance assigned) → **in_progress** (ambulance at scene) → **completed** (patient delivered to hospital) or **cancelled** (false alarm). Each transition is tracked with timestamps in `statusHistory[]`.

### Architecture Questions

**Q6: Why did you choose Context API instead of Redux?**
> Our app has 5 independent state concerns (auth, socket, theme, notifications, app state). Context API handles each as a separate provider, which is simpler than Redux for this scale. Redux would add boilerplate without significant benefit since our state updates are localized per concern.

**Q7: Explain your socket room architecture.**
> Users are **automatically assigned to rooms** based on their role on connection: `authority_dashboard`, `ambulance_network`, `hospital_network`, `citizen_network`. Additionally, they can join entity-specific rooms like `incident:<id>`, `ambulance:<id>`. When an event occurs, `socketEmitter` broadcasts to the relevant rooms only — so a hospital doesn't receive ambulance location events, and a citizen doesn't receive dispatch commands.

**Q8: How do you handle security for Socket.IO connections?**
> Socket.IO has its own **authentication middleware** (`io.use()`). On every connection attempt, we extract the JWT token from `socket.handshake.auth.token`, verify it with `jwt.verify()`, fetch the user from the database, check their account status, and attach user info to the socket object. If any step fails, the connection is rejected.

### Database Questions

**Q9: How many collections do you have and why?**
> Five collections: **Users** (accounts), **Incidents** (emergency reports), **Ambulances** (fleet vehicles), **Hospitals** (medical facilities), **Dispatches** (coordination records linking incident + ambulance + hospital). This normalized design avoids data duplication and uses ObjectId references with `populate()` for joins.

**Q10: What indexes have you created and why?**
> Key indexes: 1) `2dsphere` on location fields of Incident, Ambulance, Hospital — required for `$nearSphere` geospatial queries. 2) Compound index `{ status: 1, severityLevel: 1 }` on Incidents — speeds up "get all critical active incidents" queries. 3) `{ dispatchStatus: 1, priority: 1, dispatchTime: -1 }` on Dispatches — optimizes active dispatch dashboard queries.

**Q11: Explain the GeoJSON format used.**
> MongoDB requires location data in GeoJSON format for geospatial queries: `{ type: "Point", coordinates: [longitude, latitude] }`. Note that coordinates are `[lng, lat]` — longitude first (unlike Google Maps which uses lat, lng). We use this with 2dsphere indexes to enable distance-based queries.

### Authentication Questions

**Q12: How does JWT authentication work?**
> On login, the server creates a JWT containing `{ id: user._id }` signed with a secret key. The client stores this token and sends it in every request's `Authorization: Bearer <token>` header. The `protect` middleware extracts the token, verifies the signature using `jwt.verify()`, and loads the user from the database. If the token is expired or tampered, access is denied.

**Q13: How do you prevent unauthorized access?**
> Three layers: 1) **Authentication** — `protect` middleware requires valid JWT for all protected routes. 2) **Authorization** — `authorize('authority', 'paramedic')` middleware checks if the user's role is in the allowed list. 3) **Frontend Guards** — `ProtectedRoute` and `RoleProtectedRoute` components redirect unauthorized users before they even see the page.

**Q14: How is the password stored securely?**
> Passwords are **never stored in plain text**. Before saving, a `pre-save` Mongoose hook runs `bcrypt.hash(password, salt)` with a cost factor of 12 (generates 12 rounds of random salt). The original password is discarded. On login, `bcrypt.compare()` checks the input against the hash without ever decrypting it. Additionally, the password field has `select: false` so it's excluded from all database queries by default.

**Q15: What happens when a user changes their password?**
> The `passwordChangedAt` timestamp is updated. On every API request, the `protect` middleware calls `changedPasswordAfter(JWTTimestamp)` — if the password was changed after the token was issued, the token is rejected. This forces re-authentication, invalidating all sessions without needing a token blacklist.

---

---

### END OF PRESENTATION CONTENT

**File Count Summary:**
| Section | Files | Lines |
|---------|-------|-------|
| Backend Core | 3 | ~1,282 |
| Backend Constants | 1 | 282 |
| Backend Models | 5 | ~2,138 |
| Backend Controllers | 6 | ~2,622 |
| Backend Routes | 6 | ~693 |
| Backend Middleware | 2 | ~294 |
| Backend Utils | 3 | ~960 |
| Backend Tests | 3 | ~1,126 |
| Frontend Pages | 12 | ~4,017 |
| Frontend Components | 20 | ~2,469 |
| Frontend Services | 13 | ~3,862 |
| Frontend Contexts | 5 | ~848 |
| Frontend Hooks | 3 | ~787 |
| Frontend Utils | 4 | ~682 |
| Frontend Styles | 5 | ~5,210 |
| **TOTAL** | **~91 files** | **~27,000+ lines** |
