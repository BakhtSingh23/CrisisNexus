import { useState, useEffect } from 'react'
import Card from '../components/Card'
import LoadingSpinner from '../components/LoadingSpinner'
import { getMyIncidents } from '../services/incidentApiService'
import './Reports.css'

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

function Reports() {
  const [incidents, setIncidents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchIncidents = async () => {
      try {
        const response = await getMyIncidents()
        const data = Array.isArray(response) ? response : (response.data || response.incidents || [])
        setIncidents(data)
      } catch (error) {
        console.error('Failed to fetch incidents:', error)
        setIncidents([])
      } finally {
        setLoading(false)
      }
    }
    fetchIncidents()
  }, [])

  return (
    <div className="reports-page">
      <h1>Recent Incidents</h1>
      <p className="page-subtitle">View and analyze emergency incidents</p>

      <Card className="recent-card">
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <LoadingSpinner />
          </div>
        ) : incidents.length > 0 ? (
          <div className="incidents-list">
            {incidents.map(incident => (
              <div key={incident._id} className="incident-item">
                <div className="incident-info">
                  <div className="incident-type">{getIncidentTypeLabel(incident.incidentType)}</div>
                  <div className="incident-time">{new Date(incident.createdAt).toLocaleDateString()}</div>
                </div>
                <div className={`incident-status ${incident.status?.toLowerCase().replace(' ', '-')}`}>
                  {incident.status?.toUpperCase()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-state">No incidents reported yet</p>
        )}
      </Card>
    </div>
  )
}

export default Reports
