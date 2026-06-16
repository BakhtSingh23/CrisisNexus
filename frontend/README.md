# CrisisNexus Frontend

Modern React application for emergency response management.

## Project Structure

```
src/
├── components/      # Reusable React components
├── pages/          # Page components (Dashboard, Incidents, etc.)
├── services/       # API communication and business logic
├── App.jsx         # Main app component with routing
├── main.jsx        # React entry point
├── index.css       # Global styles
└── App.css         # App component styles
```

## Getting Started

### Prerequisites
- Node.js 16+ and npm/yarn

### Installation

```bash
cd frontend
npm install
```

### Development

```bash
npm run dev
```

Server will run on `http://localhost:3000`

### Build for Production

```bash
npm run build
```

Output goes to `dist/` folder

## API Integration

The frontend connects to the backend API at `http://localhost:5000/api/v1`

### Environment Variables

Create a `.env` file:

```
VITE_API_URL=http://localhost:5000/api/v1
```

## Features

✅ Component-based architecture
✅ React Router for navigation
✅ Axios for API communication with interceptors
✅ Environment variable support
✅ Real-time updates via Socket.IO ready
✅ Role-based access control ready
✅ Responsive design with CSS variables

## Available Routes

- `/` - Dashboard
- `/incidents` - Incident reporting and management
- `/ambulances` - Real-time ambulance tracking
- `/hospitals` - Hospital management and status

## Services

All API calls are centralized in `src/services/`:

- `incidentService` - Incident CRUD operations
- `ambulanceService` - Ambulance CRUD operations
- `hospitalService` - Hospital CRUD operations
- `dispatchService` - Dispatch CRUD operations

## Authentication

JWT tokens are automatically included in API requests and stored in localStorage. On 401 errors, users are redirected to login.
