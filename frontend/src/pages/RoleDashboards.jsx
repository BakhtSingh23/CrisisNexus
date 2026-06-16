import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Card from '../components/Card'
import Button from '../components/Button'
import { useAuth } from '../context/AuthContext'
import { getIncidents, getMyIncidents } from '../services/incidentApiService'
import LoadingSpinner from '../components/LoadingSpinner'
import { useCountUp } from '../hooks/useCountUp'
import './RoleDashboards.css'

// Helper function to format incident type
const getIncidentTypeLabel = (type) => {
  const labels = {
    'medical_emergency': 'Medical Emergency',
    'road_accident': 'Road Accident',
    'fire': 'Fire',
    'natural_disaster': 'Natural Disaster',
    'violence_crime': 'Violence/Crime',
    'drowning': 'Drowning',
    'cardiac_arrest': 'Cardiac Arrest',
    'choking': 'Choking',
    'poisoning': 'Poisoning',
    'other': 'Other'
  }
  return labels[type] || type
}

/**
 * ============================================
 * CITIZEN DASHBOARD
 * ============================================
 * Features:
 * - Report emergencies
 * - View my incidents
 * - Track response status
 * - Emergency contacts
 */
export function CitizenDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [myIncidents, setMyIncidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // Fetch user's incidents from API
  useEffect(() => {
    const fetchMyIncidents = async () => {
      try {
        setLoading(true)
        const response = await getMyIncidents()
        // Handle both direct data and paginated response
        const incidents = Array.isArray(response) ? response : (response.data || response.incidents || [])
        setMyIncidents(incidents)
        setError(null)
      } catch (err) {
        console.error('Failed to fetch my incidents:', err)
        // Don't fail silently but allow the page to show empty state
        setMyIncidents([])
        setError(null)
      } finally {
        setLoading(false)
      }
    }

    fetchMyIncidents()
  }, [])

  return (
    <div className="role-dashboard citizen-dashboard">
      <div className="dashboard-header">
        <h1>👤 Citizen Dashboard</h1>
        <p>Report emergencies and track response status</p>
      </div>

      <div className="welcome-card">
        <Card className="primary">
          <div className="welcome-content">
            <h2>Welcome, {user?.name || user?.email.split('@')[0]}</h2>
            <p>Thank you for using CrisisNexus. Your safety is our priority.</p>
          </div>
        </Card>
      </div>

      {/* Quick Stats */}
      <div className="stats-row">
        <Card className="stat-card">
          <h4>Total Reports</h4>
          <div className="stat-number">{myIncidents.length}</div>
        </Card>
        <Card className="stat-card">
          <h4>Resolved</h4>
          <div className="stat-number success">{myIncidents.filter(i => i.status === 'completed').length}</div>
        </Card>
        <Card className="stat-card">
          <h4>In Progress</h4>
          <div className="stat-number warning">{myIncidents.filter(i => i.status === 'reported' || i.status === 'accepted').length}</div>
        </Card>
      </div>

      {/* Main Actions */}
      <div className="dashboard-grid">
        <Card className="primary action-card">
          <div className="card-icon">🆘</div>
          <h3>Report Emergency</h3>
          <p>Report an emergency incident to authorities immediately</p>
          <Button 
            variant="primary" 
            onClick={() => navigate('/incidents')}
          >
            Report Now
          </Button>
        </Card>

        <Card className="action-card">
          <div className="card-icon">📋</div>
          <h3>My Incidents</h3>
          <p>View all incidents you have reported</p>
          <Button variant="ghost">View All ({myIncidents.length})</Button>
        </Card>

        <Card className="action-card">
          <div className="card-icon">📍</div>
          <h3>Find Ambulance</h3>
          <p>Locate nearest ambulance and emergency services</p>
          <Button 
            variant="ghost"
            onClick={() => navigate('/ambulances')}
          >
            Search Nearby
          </Button>
        </Card>

        <Card className="action-card">
          <div className="card-icon">📱</div>
          <h3>Emergency Contacts</h3>
          <p>Save and manage emergency contact numbers</p>
          <Button variant="ghost">Manage Contacts</Button>
        </Card>
      </div>

    </div>
  )
}

/**
 * ============================================
 * AUTHORITY DASHBOARD
 * ============================================
 * Features:
 * - Monitor active incidents
 * - Manage dispatches
 * - View available resources
 * - Generate reports
 */
export function AuthorityDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [activeIncidents, setActiveIncidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [resources, setResources] = useState({
    ambulances: { total: 15, available: 8, inTransit: 5, busy: 2 },
    paramedics: { total: 42, available: 18, onCall: 24 },
    hospitals: { total: 8, accepting: 6, full: 2 }
  })

  const animIncidents = useCountUp(activeIncidents.length, 1000, 300)
  const animInTransit = useCountUp(resources.ambulances.inTransit, 1000, 500)
  const animAvailable = useCountUp(resources.ambulances.available, 1000, 700)
  const animHospitals = useCountUp(resources.hospitals.accepting, 1000, 900)

  // Fetch incidents from API
  useEffect(() => {
    const fetchIncidents = async () => {
      try {
        setLoading(true)
        const response = await getIncidents()
        // Handle both direct data and paginated response
        const incidents = Array.isArray(response) ? response : (response.data || response.incidents || [])
        setActiveIncidents(incidents)
        setError(null)
      } catch (err) {
        console.error('Failed to fetch incidents:', err)
        setError(err.message)
        setActiveIncidents([])
      } finally {
        setLoading(false)
      }
    }

    fetchIncidents()
  }, [])

  return (
    <div className="role-dashboard authority-dashboard">
      <div className="dashboard-header">
        <h1>🚨 Authority Dashboard</h1>
        <p>Coordinate and manage emergency response operations</p>
      </div>

      <div className="welcome-card">
        <Card className="success">
          <div className="welcome-content">
            <h2>Emergency Coordinator: {user?.email}</h2>
            <p>System Status: ✅ All systems operational</p>
          </div>
        </Card>
      </div>

      {/* Critical Metrics */}
      <div className="metrics-grid">
        <Card className="metric-card danger">
          <h4>Active Incidents</h4>
          <div className="metric-value">{animIncidents}</div>
          <p className="metric-detail">Requires immediate attention</p>
        </Card>
        <Card className="metric-card warning">
          <h4>In Transit</h4>
          <div className="metric-value">{animInTransit}</div>
          <p className="metric-detail">Ambulances on the way</p>
        </Card>
        <Card className="metric-card primary">
          <h4>Available Resources</h4>
          <div className="metric-value">{animAvailable}</div>
          <p className="metric-detail">Ready to deploy</p>
        </Card>
        <Card className="metric-card success">
          <h4>Hospitals Ready</h4>
          <div className="metric-value">{animHospitals}</div>
          <p className="metric-detail">Accepting patients</p>
        </Card>
      </div>

      {/* Main Controls */}
      <div className="dashboard-grid">
        <Card className="danger control-card">
          <div className="card-icon">🚨</div>
          <h3>Active Incidents ({activeIncidents.length})</h3>
          <p>Monitor and manage ongoing emergencies</p>
          <Button 
            variant="danger"
            onClick={() => navigate('/incidents')}
          >
            View All
          </Button>
        </Card>

        <Card className="warning control-card">
          <div className="card-icon">🚑</div>
          <h3>Dispatch Management</h3>
          <p>Assign and track ambulance dispatches</p>
          <Button variant="warning">Manage Dispatches</Button>
        </Card>

        <Card className="primary control-card">
          <div className="card-icon">📍</div>
          <h3>Resource Status</h3>
          <p>View available ambulances and hospitals</p>
          <Button 
            variant="primary"
            onClick={() => navigate('/ambulances')}
          >
            Check Status
          </Button>
        </Card>

        <Card className="control-card">
          <div className="card-icon">📊</div>
          <h3>Generate Reports</h3>
          <p>Create coordination and incident reports</p>
          <Button 
            variant="ghost"
            onClick={() => navigate('/reports')}
          >
            View Reports
          </Button>
        </Card>
      </div>

      {/* Active Incidents Table */}
      <Card className="incidents-table-card">
        <h3>Active Incidents - Real Time</h3>
        {loading ? (
          <div style={{ textAlign: 'center', padding: '20px' }}>
            <LoadingSpinner />
          </div>
        ) : error ? (
          <div style={{ color: '#d32f2f', padding: '20px' }}>
            ⚠️ Error loading incidents: {error}
          </div>
        ) : activeIncidents.length > 0 ? (
          <div className="incidents-table">
            <div className="table-header">
              <div className="col-type">Type</div>
              <div className="col-severity">Status</div>
              <div className="col-location">Location</div>
              <div className="col-ambulances">Priority</div>
              <div className="col-action">Action</div>
            </div>
            {activeIncidents.map(incident => (
              <div key={incident._id} className="table-row">
                <div className="col-type">{getIncidentTypeLabel(incident.incidentType)}</div>
                <div className={`col-severity severity-${incident.status.toLowerCase()}`}>
                  {incident.status}
                </div>
                <div className="col-location">{incident.location?.address || 'Unknown'}</div>
                <div className="col-ambulances">Priority {incident.priority}</div>
                <div className="col-action">
                  <Button variant="ghost" size="small">Details</Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: '20px', textAlign: 'center', color: '#666' }}>
            No incidents reported yet
          </div>
        )}
      </Card>
    </div>
  )
}

/**
 * ============================================
 * PARAMEDIC DASHBOARD
 * ============================================
 * Features:
 * - Ambulance status
 * - Active calls/assignments
 * - GPS tracking
 * - Equipment inventory
 */
export function ParamedicDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [ambulanceStatus, setAmbulanceStatus] = useState('available')
  const [activeCallsData, setActiveCallsData] = useState([
    { id: 1, type: 'Medical Emergency', address: 'Hospital Road', eta: '5 mins', priority: 'High' },
    { id: 2, type: 'Road Accident', address: 'Highway 5', eta: 'En Route', priority: 'Critical' }
  ])

  const toggleStatus = () => {
    setAmbulanceStatus(ambulanceStatus === 'available' ? 'busy' : 'available')
  }

  return (
    <div className="role-dashboard paramedic-dashboard">
      <div className="dashboard-header">
        <h1>🚑 Paramedic Dashboard</h1>
        <p>Manage ambulance operations and respond to emergency calls</p>
      </div>

      <div className="welcome-card">
        <Card className="primary">
          <div className="welcome-content">
            <h2>Paramedic Officer: {user?.email}</h2>
            <p>Ambulance ID: AMB-001 | Station: Central</p>
          </div>
        </Card>
      </div>

      {/* Status Cards */}
      <div className="status-grid">
        <Card className={`status-card ${ambulanceStatus}`}>
          <div className="status-indicator"></div>
          <h4>Ambulance Status</h4>
          <div className="status-value">{ambulanceStatus.toUpperCase()}</div>
          <Button 
            variant="primary"
            size="small"
            onClick={toggleStatus}
          >
            Toggle Status
          </Button>
        </Card>

        <Card className="status-card">
          <h4>Total Calls Today</h4>
          <div className="status-value">12</div>
          <p className="status-detail">4 hours shift</p>
        </Card>

        <Card className="status-card">
          <h4>Patients Transported</h4>
          <div className="status-value">8</div>
          <p className="status-detail">100% successful</p>
        </Card>

        <Card className="status-card">
          <h4>Fuel Level</h4>
          <div className="status-value">85%</div>
          <p className="status-detail">Fully stocked</p>
        </Card>
      </div>

      {/* Main Controls */}
      <div className="dashboard-grid">
        <Card className="danger action-card">
          <div className="card-icon">📞</div>
          <h3>Active Calls ({activeCallsData.length})</h3>
          <p>View assigned emergency calls</p>
          <Button variant="danger">View Calls</Button>
        </Card>

        <Card className="primary action-card">
          <div className="card-icon">📍</div>
          <h3>Live GPS Location</h3>
          <p>Share real-time location with authority</p>
          <Button 
            variant="primary"
            onClick={() => navigate('/ambulances')}
          >
            Update Location
          </Button>
        </Card>

        <Card className="action-card">
          <div className="card-icon">🩺</div>
          <h3>Equipment Check</h3>
          <p>Verify ambulance inventory and supplies</p>
          <Button variant="ghost">Check Inventory</Button>
        </Card>

        <Card className="action-card">
          <div className="card-icon">🏥</div>
          <h3>Nearby Hospitals</h3>
          <p>Find hospitals with available beds</p>
          <Button 
            variant="ghost"
            onClick={() => navigate('/hospitals')}
          >
            Find Hospitals
          </Button>
        </Card>
      </div>

      {/* Active Calls */}
      <Card className="calls-card">
        <h3>Current Assignments</h3>
        <div className="calls-list">
          {activeCallsData.length > 0 ? (
            activeCallsData.map(call => (
              <div key={call.id} className="call-item">
                <div className="call-icon">📍</div>
                <div className="call-info">
                  <div className="call-type">{call.type}</div>
                  <div className="call-address">{call.address}</div>
                </div>
                <div className={`call-priority ${call.priority.toLowerCase()}`}>
                  {call.priority}
                </div>
                <div className="call-eta">
                  <strong>{call.eta}</strong>
                </div>
              </div>
            ))
          ) : (
            <p className="empty-state">No active calls</p>
          )}
        </div>
      </Card>
    </div>
  )
}

/**
 * ============================================
 * HOSPITAL DASHBOARD
 * ============================================
 * Features:
 * - Bed management
 * - ICU status
 * - Incoming patients
 * - Resource management
 */
export function HospitalDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [bedStatus, setBedStatus] = useState({
    totalBeds: 200,
    occupied: 145,
    available: 55,
    icuTotal: 20,
    icuOccupied: 12,
    icuAvailable: 8,
    emergency: { total: 30, occupied: 28, available: 2 }
  })

  const [incomingPatients, setIncomingPatients] = useState([
    { id: 1, type: 'Medical Emergency', eta: '10 mins', severity: 'Critical', assigned: 'ICU' },
    { id: 2, type: 'Road Accident', eta: '25 mins', severity: 'High', assigned: 'Emergency' },
    { id: 3, type: 'Cardiac Arrest', eta: '5 mins', severity: 'Critical', assigned: 'ICU' }
  ])

  return (
    <div className="role-dashboard hospital-dashboard">
      <div className="dashboard-header">
        <h1>🏥 Hospital Dashboard</h1>
        <p>Manage hospital resources and patient capacity</p>
      </div>

      <div className="welcome-card">
        <Card className="primary">
          <div className="welcome-content">
            <h2>Hospital Administration: {user?.email}</h2>
            <p>Central Medical Hospital | Occupancy: {Math.round((bedStatus.occupied/bedStatus.totalBeds)*100)}%</p>
          </div>
        </Card>
      </div>

      {/* Capacity Overview */}
      <div className="capacity-grid">
        <Card className="capacity-card">
          <h4>General Beds</h4>
          <div className="capacity-bar">
            <div className="capacity-fill" style={{width: `${(bedStatus.occupied/bedStatus.totalBeds)*100}%`}}></div>
          </div>
          <p className="capacity-info">{bedStatus.occupied}/{bedStatus.totalBeds} occupied</p>
        </Card>

        <Card className="capacity-card">
          <h4>ICU Beds</h4>
          <div className="capacity-bar">
            <div className="capacity-fill danger" style={{width: `${(bedStatus.icuOccupied/bedStatus.icuTotal)*100}%`}}></div>
          </div>
          <p className="capacity-info">{bedStatus.icuOccupied}/{bedStatus.icuTotal} occupied</p>
        </Card>

        <Card className="capacity-card">
          <h4>Emergency</h4>
          <div className="capacity-bar">
            <div className="capacity-fill critical" style={{width: `${(bedStatus.emergency.occupied/bedStatus.emergency.total)*100}%`}}></div>
          </div>
          <p className="capacity-info">{bedStatus.emergency.occupied}/{bedStatus.emergency.total} occupied</p>
        </Card>

        <Card className="capacity-card">
          <h4>Available Beds</h4>
          <div className="status-value">{bedStatus.available}</div>
          <p className="status-detail">Ready for new patients</p>
        </Card>
      </div>

      {/* Main Controls */}
      <div className="dashboard-grid">
        <Card className="primary control-card">
          <div className="card-icon">🛏️</div>
          <h3>Bed Management</h3>
          <p>Update bed status and availability</p>
          <Button variant="primary">Manage Beds</Button>
        </Card>

        <Card className="danger control-card">
          <div className="card-icon">🚨</div>
          <h3>ICU Status</h3>
          <p>ICU: {bedStatus.icuAvailable} beds available</p>
          <Button variant="danger">Update ICU</Button>
        </Card>

        <Card className="warning control-card">
          <div className="card-icon">🚑</div>
          <h3>Incoming Patients ({incomingPatients.length})</h3>
          <p>Ambulances en route to hospital</p>
          <Button variant="warning">View Details</Button>
        </Card>

        <Card className="control-card">
          <div className="card-icon">📊</div>
          <h3>Resources</h3>
          <p>Manage equipment and staff</p>
          <Button 
            variant="ghost"
            onClick={() => navigate('/hospitals')}
          >
            Manage Resources
          </Button>
        </Card>
      </div>

      {/* Incoming Patients */}
      <Card className="incoming-card">
        <h3>Incoming Patients - Real Time</h3>
        <div className="incoming-list">
          {incomingPatients.length > 0 ? (
            incomingPatients.map(patient => (
              <div key={patient.id} className="patient-item">
                <div className={`severity-badge ${patient.severity.toLowerCase()}`}>
                  {patient.severity}
                </div>
                <div className="patient-info">
                  <div className="patient-type">{patient.type}</div>
                  <div className="patient-ward">Assigned: <strong>{patient.assigned}</strong></div>
                </div>
                <div className="patient-eta">
                  <div className="eta-badge">{patient.eta}</div>
                </div>
              </div>
            ))
          ) : (
            <p className="empty-state">No incoming patients</p>
          )}
        </div>
      </Card>
    </div>
  )
}
