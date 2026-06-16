# CrisisNexus - Backend

A comprehensive MongoDB-based backend system for managing emergency responses, ambulance dispatching, and hospital coordination.

## 📋 Table of Contents

- [Features](#features)
- [Database Models](#database-models)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Application](#running-the-application)
- [API Endpoints](#api-endpoints)
- [Database Schema](#database-schema)
- [Error Handling](#error-handling)

## ✨ Features

- **User Management**: Authentication and role-based access control (citizen, authority, paramedic, hospital)
- **Incident Reporting**: Geospatial incident tracking with severity levels
- **Ambulance Dispatch**: Real-time ambulance tracking and availability management
- **Hospital Coordination**: Bed availability and readiness status tracking
- **Dispatch Management**: Complete dispatch lifecycle tracking with metrics
- **Geospatial Queries**: Find nearest hospitals and ambulances using MongoDB's geospatial features

## 🗄️ Database Models

1. **User** - Authentication and user management
2. **Incident** - Emergency incident tracking with geolocation
3. **Ambulance** - Ambulance fleet management with real-time location
4. **Hospital** - Hospital capacity and readiness status
5. **Dispatch** - Dispatch coordination linking incidents, ambulances, and hospitals

## 🔧 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18.0.0 or higher)
- **npm** (v9.0.0 or higher)
- **MongoDB Atlas Account** (free tier available)

## 📦 Installation

1. **Clone the repository** (or create a new directory)

```bash
mkdir emergency-response-backend
cd emergency-response-backend
```

2. **Copy all the model files** to your project directory:
   - `User.js`
   - `Incident.js`
   - `Ambulance.js`
   - `Hospital.js`
   - `Dispatch.js`
   - `db.js`
   - `server.js`
   - `package.json`

3. **Install dependencies**

```bash
npm install
```

## ⚙️ Configuration

### 1. Create MongoDB Atlas Cluster

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free account or sign in
3. Create a new cluster (free tier M0 is sufficient)
4. Click "Connect" → "Connect your application"
5. Copy the connection string

### 2. Setup Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit the `.env` file and update with your credentials:

```env
# MongoDB Atlas Connection
MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/emergency-response?retryWrites=true&w=majority

# Server Configuration
PORT=5000
NODE_ENV=development

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRE=7d
```

**Important**: Replace the following in your connection string:
- `username` - Your MongoDB Atlas username
- `password` - Your MongoDB Atlas password
- `cluster0.xxxxx.mongodb.net` - Your cluster URL
- `emergency-response` - Your database name

### 3. Network Access (MongoDB Atlas)

1. In MongoDB Atlas, go to "Network Access"
2. Click "Add IP Address"
3. Either add your current IP or "Allow Access from Anywhere" (0.0.0.0/0) for development

### 4. Database User (MongoDB Atlas)

1. In MongoDB Atlas, go to "Database Access"
2. Create a new database user with read/write permissions
3. Use these credentials in your connection string

## 🚀 Running the Application

### Development Mode (with auto-restart)

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

You should see output like this:

```
🔄 Connecting to MongoDB Atlas...
✅ MongoDB Atlas Connected Successfully!
📍 Host: cluster0-shard-00-01.xxxxx.mongodb.net
🗄️  Database: emergency-response
🔌 Connection State: Connected
🚀 Server started successfully!
🌐 Environment: development
📡 Server running on port 5000
🔗 API URL: http://localhost:5000/api/v1
💚 Health Check: http://localhost:5000/health
```

## 🔍 Testing the Connection

### Health Check

```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2026-01-19T...",
  "environment": "development"
}
```

### API Info

```bash
curl http://localhost:5000/api/v1
```

## 📚 API Endpoints (Planned)

Once you implement the routes, your API will support:

```
POST   /api/v1/users/register          - Register new user
POST   /api/v1/users/login             - User login
GET    /api/v1/users/me                - Get current user

POST   /api/v1/incidents               - Report new incident
GET    /api/v1/incidents               - Get all incidents
GET    /api/v1/incidents/:id           - Get incident by ID
PUT    /api/v1/incidents/:id           - Update incident
GET    /api/v1/incidents/nearby        - Find nearby incidents

GET    /api/v1/ambulances              - Get all ambulances
GET    /api/v1/ambulances/:id          - Get ambulance by ID
PUT    /api/v1/ambulances/:id/location - Update ambulance location
GET    /api/v1/ambulances/available    - Get available ambulances
GET    /api/v1/ambulances/nearest      - Find nearest ambulances

GET    /api/v1/hospitals               - Get all hospitals
GET    /api/v1/hospitals/:id           - Get hospital by ID
PUT    /api/v1/hospitals/:id/beds      - Update bed availability
GET    /api/v1/hospitals/nearest       - Find nearest hospitals
GET    /api/v1/hospitals/available     - Get hospitals with beds

POST   /api/v1/dispatches              - Create new dispatch
GET    /api/v1/dispatches              - Get all dispatches
GET    /api/v1/dispatches/:id          - Get dispatch by ID
PUT    /api/v1/dispatches/:id/status   - Update dispatch status
GET    /api/v1/dispatches/active       - Get active dispatches
```

## 🗂️ Database Schema

### User Schema
- Authentication fields (name, email/phone, password)
- Role-based access (citizen, authority, paramedic, hospital)
- Account status tracking

### Incident Schema
- Incident type and severity
- GeoJSON location with 2dsphere indexing
- Status workflow (reported → verified → dispatched → completed)
- Reporter and assigned resources

### Ambulance Schema
- Vehicle identifier and type
- Real-time GeoJSON location
- Availability status
- Equipment and crew tracking

### Hospital Schema
- Bed capacity (general and ICU)
- Readiness status (auto-calculated)
- Specializations and facilities
- GeoJSON location

### Dispatch Schema
- Links Incident, Ambulance, and Hospital
- Complete timeline tracking
- Response metrics (auto-calculated)
- Communication and treatment logs

## 🛡️ Error Handling

The database connection includes comprehensive error handling:

- **Connection Errors**: Detailed error messages with troubleshooting tips
- **Authentication Failures**: Credential validation
- **Network Issues**: IP whitelist reminders
- **Graceful Shutdown**: Proper cleanup on SIGINT/SIGTERM
- **Reconnection Logic**: Automatic retry with exponential backoff

## 📊 Connection Events

The system logs the following MongoDB events:

- ✅ `connected` - Initial connection established
- ❌ `error` - Connection error occurred
- 🔌 `disconnected` - Connection lost
- 🔄 `reconnected` - Successfully reconnected
- ❌ `reconnectFailed` - Reconnection attempts failed

## 🔒 Security Best Practices

1. **Never commit `.env` file** to version control
2. **Use strong passwords** for MongoDB Atlas users
3. **Restrict IP access** in production (avoid 0.0.0.0/0)
4. **Enable MongoDB Atlas encryption** at rest
5. **Use environment-specific** connection strings
6. **Rotate JWT secrets** regularly
7. **Implement rate limiting** for APIs

## 🐛 Troubleshooting

### "MongoDB connection string not found"
- Ensure `.env` file exists
- Verify `MONGODB_URI` or `MONGO_URI` is set

### "Authentication failed"
- Check username and password in connection string
- Verify database user exists in MongoDB Atlas

### "IP not whitelisted"
- Add your IP address in MongoDB Atlas Network Access
- Or temporarily allow all IPs (0.0.0.0/0) for testing

### "ENOTFOUND" or "getaddrinfo" errors
- Check your internet connection
- Verify cluster URL is correct
- Ensure no firewall blocking MongoDB Atlas

### Port already in use
- Change `PORT` in `.env` file
- Or kill the process using the port: `lsof -ti:5000 | xargs kill -9`

## 📝 Next Steps

1. Implement authentication routes (`/routes/userRoutes.js`)
2. Create CRUD routes for all models
3. Add validation middleware
4. Implement JWT authentication
5. Add geospatial query endpoints
6. Set up WebSocket for real-time updates
7. Create comprehensive API documentation
8. Add unit and integration tests

## 📄 License

MIT License - feel free to use this code for your projects!

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

---

**Built with ❤️ for Emergency Response Management**