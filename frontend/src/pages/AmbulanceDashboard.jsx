import React, { useEffect, useMemo, useState } from 'react'
import MapView from '../components/MapView'
import { useAuth } from '../context/AuthContext'
import { useSocket } from '../context/SocketContext'
import { getAmbulances } from '../services/ambulanceApiService'
import useDemoSimulation from '../hooks/useDemoSimulation'
import '../styles/AmbulanceDashboard.css'

const DEFAULT_CENTER = [16.9891, 82.2475] // Kakinada, Andhra Pradesh, India

const toLatLng = (point) => {
  if (!point) return null

  if (Array.isArray(point) && point.length === 2) {
    return [point[0], point[1]]
  }

  if (point.coordinates && Array.isArray(point.coordinates) && point.coordinates.length === 2) {
    return [point.coordinates[1], point.coordinates[0]]
  }

  const lat = point.lat ?? point.latitude
  const lng = point.lng ?? point.longitude

  if (typeof lat === 'number' && typeof lng === 'number') {
    return [lat, lng]
  }

  return null
}

const AmbulanceDashboard = () => {
  const { user } = useAuth()
  const { socket } = useSocket()
  const [ambulances, setAmbulances] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedAmbulanceId, setSelectedAmbulanceId] = useState(null)
  const [showDetailModal, setShowDetailModal] = useState(false)
  const [selectedAmbulance, setSelectedAmbulance] = useState(null)
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER)

  // Demo simulation hook
  const {
    demoIncidents,
    ambulanceOverrides,
    routeLines,
    etaInfo,
    arrivals,
    simulating,
    simulateIncident,
    dispatchToIncident,
  } = useDemoSimulation(ambulances, mapCenter, socket)

  useEffect(() => {
    const fetchAmbulances = async () => {
      try {
        setLoading(true)
        const data = await getAmbulances()
        console.log('📦 Ambulances loaded:', data)
        setAmbulances(data || [])
        setError('')
      } catch (err) {
        console.error('❌ Error fetching ambulances:', err)
        // Use demo data on error
        const demoAmbulances = [
          {
            _id: 'demo_amb_001',
            vehicleIdentifier: 'AMB-001',
            status: 'idle',
            vehicleType: 'advanced',
            currentLocation: { address: 'Kakinada City Center, Andhra Pradesh', latitude: 16.9891, longitude: 82.2475 },
            position: [16.9891, 82.2475],
          },
          {
            _id: 'demo_amb_002',
            vehicleIdentifier: 'AMB-002',
            status: 'responding',
            vehicleType: 'basic',
            currentLocation: { address: 'Kakinada Port Area, Andhra Pradesh', latitude: 16.9845, longitude: 82.2640 },
            position: [16.9845, 82.2640],
          },
          {
            _id: 'demo_amb_003',
            vehicleIdentifier: 'AMB-003',
            status: 'in-transit',
            vehicleType: 'critical-care',
            currentLocation: { address: 'Ravulapalem, Andhra Pradesh', latitude: 16.8956, longitude: 82.1834 },
            position: [16.8956, 82.1834],
          },
          {
            _id: 'demo_amb_004',
            vehicleIdentifier: 'AMB-004',
            status: 'idle',
            vehicleType: 'basic',
            currentLocation: { address: 'Rajanagaram, Andhra Pradesh', latitude: 17.0589, longitude: 81.8964 },
            position: [17.0589, 81.8964],
          },
          {
            _id: 'demo_amb_005',
            vehicleIdentifier: 'AMB-005',
            status: 'available',
            vehicleType: 'advanced',
            currentLocation: { address: 'Pithapuram, Andhra Pradesh', latitude: 16.7289, longitude: 82.0834 },
            position: [16.7289, 82.0834],
          },
        ]
        setAmbulances(demoAmbulances)
        setError(`Using demo data - ${err.message}`)
      } finally {
        setLoading(false)
      }
    }

    fetchAmbulances()
  }, [])

  useEffect(() => {
    // Update map center to first ambulance if available
    if (ambulances.length > 0) {
      const firstPosition = toLatLng(ambulances[0].position || ambulances[0].currentLocation)
      if (firstPosition) {
        setMapCenter(firstPosition)
      }
    }
  }, [ambulances])

  useEffect(() => {
    if (!socket) return

    const handleLocation = (payload) => {
      const position = toLatLng(payload.position || payload.location || payload.coords || {
        latitude: payload.latitude,
        longitude: payload.longitude
      })

      if (!position) return

      setAmbulances(prev => {
        const next = [...prev]
        const idx = next.findIndex(a => (a._id || a.id) === payload.ambulanceId)
        const updated = idx >= 0 ? next[idx] : { _id: payload.ambulanceId }

        next[idx >= 0 ? idx : next.length] = {
          ...updated,
          position,
          status: payload.status || updated.status,
          vehicleIdentifier: payload.vehicleIdentifier || updated.vehicleIdentifier,
          assignedIncidentId: payload.assignedIncidentId || updated.assignedIncidentId,
          lastUpdated: new Date().toISOString()
        }

        return next
      })
    }

    const handleStatus = (payload) => {
      setAmbulances(prev => prev.map(a =>
        (a._id || a.id) === payload.ambulanceId
          ? { ...a, status: payload.status || a.status }
          : a
      ))
    }

    socket.on('ambulance_location_streaming', handleLocation)
    socket.on('ambulance_status_updated', handleStatus)

    return () => {
      socket.off('ambulance_location_streaming', handleLocation)
      socket.off('ambulance_status_updated', handleStatus)
    }
  }, [socket])

  const handleMarkerClick = (marker) => {
    console.log('🔍 Marker clicked:', marker)
    console.log('📋 Current ambulances:', ambulances)
    
    // Try to find the ambulance
    let amb = ambulances.find(a => (a._id || a.id) === marker.id)
    
    // If not found by ID, try to find by matching the marker info
    if (!amb && ambulances.length > 0) {
      console.warn('⚠️ Ambulance not found by ID, using first ambulance as fallback')
      amb = ambulances[0]
    }
    
    console.log('✅ Target ambulance:', amb)
    
    // Always open modal if we have any ambulance data
    if (amb || ambulances.length > 0) {
      const targetAmb = amb || ambulances[0]
      setSelectedAmbulance(targetAmb)
      setSelectedAmbulanceId((targetAmb._id || targetAmb.id || marker.id))
      setShowDetailModal(true)
      console.log('🚀 Modal state set - showDetailModal: true, ambulance:', targetAmb)
    } else {
      console.error('❌ No ambulances available')
    }
  }

  const mapAmbulances = useMemo(() => (
    ambulances
      .map(amb => {
        const id = amb._id || amb.id
        // Use demo override position if the ambulance is being animated
        const overridePos = ambulanceOverrides[id]
        const position = overridePos || toLatLng(amb.position || amb.currentLocation || amb.location)
        if (!position) return null

        return {
          type: 'ambulance',
          id,
          position,
          status: overridePos ? 'responding' : amb.status,
          assignedIncidentId: amb.assignedIncidentId,
          label: 'A',
          popup: (
            <div style={{ minWidth: '160px' }}>
              <strong>{amb.vehicleIdentifier || `Ambulance ${id}`}</strong>
              <div>Status: {overridePos ? 'responding' : (amb.status || 'unknown')}</div>
              {amb.assignedIncidentId && <div>Assigned: {amb.assignedIncidentId}</div>}
              {amb.lastUpdated && <div>Updated: {new Date(amb.lastUpdated).toLocaleTimeString()}</div>}
            </div>
          )
        }
      })
      .filter(Boolean)
  ), [ambulances, ambulanceOverrides])

  const handleCloseModal = () => {
    console.log('❌ Closing modal')
    setShowDetailModal(false)
    setTimeout(() => {
      setSelectedAmbulance(null)
      setSelectedAmbulanceId(null)
    }, 300)
  }

  console.log('🔄 Render state:', {
    showDetailModal,
    selectedAmbulance: selectedAmbulance ? selectedAmbulance.vehicleIdentifier || selectedAmbulance._id : null,
    ambulancesCount: ambulances.length
  })

  return (
    <div className="ambulance-dashboard" style={{ minHeight: '100vh', background: 'var(--bg-deep, #0d0f17)', padding: '20px' }}>
      {/* Debug Info */}
      {process.env.NODE_ENV === 'development' && (
        <div style={{
          position: 'fixed',
          top: 10,
          right: 10,
          background: '#1f2937',
          color: 'white',
          padding: '8px 12px',
          borderRadius: '6px',
          fontSize: '12px',
          zIndex: 10000
        }}>
          Modal: {showDetailModal ? '✅ OPEN' : '❌ CLOSED'} | 
          Selected: {selectedAmbulance ? '✅' : '❌'} | 
          Count: {ambulances.length}
        </div>
      )}
      
      <div className="dashboard-header" style={{ background: 'linear-gradient(135deg, #1e1648 0%, #2e2060 40%, #3a2872 100%)', padding: '30px', borderRadius: '12px', color: 'white', marginBottom: '30px', borderBottom: '1px solid rgba(108,71,255,0.25)', boxShadow: '0 4px 24px rgba(58,40,114,0.35)' }}>
        <div className="header-content">
          <h1 style={{ margin: '0 0 5px 0', fontSize: '32px', fontWeight: 'bold', color: 'white' }}>🚑 Ambulance Dashboard</h1>
          <p style={{ margin: '0', color: 'rgba(255,255,255,0.9)', fontSize: '16px' }}>Live ambulance tracking and assignments</p>
        </div>
      </div>

      {error && <div className="error-message" style={{ background: 'rgba(255,77,109,0.12)', color: '#ff8099', border: '1px solid rgba(255,77,109,0.3)', padding: '12px', borderRadius: '8px', marginBottom: '20px' }}>{error}</div>}
      {loading && <div className="loading-container" style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>Loading ambulances...</div>}

      {!loading && (
        <>
          <div className="map-section" style={{ marginBottom: '30px', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)' }}>
            <MapView
              center={mapCenter}
              zoom={12}
              ambulances={mapAmbulances}
              enableUserLocation
              autoCenterOnUser={false}
              height="420px"
              onAmbulanceClick={handleMarkerClick}
              demoIncidents={demoIncidents}
              demoRouteLines={routeLines}
              demoEtaInfo={etaInfo}
              demoArrivals={arrivals}
            />

            {/* ETA overlay */}
            {Object.keys(etaInfo).length > 0 && (
              <div className="demo-eta-overlay">
                {Object.entries(etaInfo).map(([ambId, info]) => (
                  <div key={ambId} className="demo-eta-card">
                    <span className="demo-eta-icon">🚑</span>
                    <span className="demo-eta-label">ETA</span>
                    <span className="demo-eta-time">{info.secondsRemaining}s</span>
                    <div className="demo-eta-bar">
                      <div
                        className="demo-eta-bar-fill"
                        style={{ width: `${Math.max(0, 100 - (info.secondsRemaining / info.totalSeconds) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Arrival banners */}
            {arrivals.map(a => (
              <div key={a.incidentId} className="demo-arrival-banner">
                ✅ {a.message} — Incident {a.incidentId.slice(-6)}
              </div>
            ))}
          </div>

          {/* Demo Simulate Button */}
          <div style={{ marginBottom: '20px', display: 'flex', gap: '12px', alignItems: 'center' }}>
            <button
              className="demo-simulate-btn"
              onClick={simulateIncident}
              disabled={simulating}
            >
              {simulating ? '⏳ Dispatching…' : '🚨 Dispatch to Latest Incident'}
            </button>
            {simulating && (
              <span style={{ color: '#f59e0b', fontSize: '14px', fontWeight: 500 }}>
                Ambulance en route to real incident location
              </span>
            )}
          </div>

          <div className="ambulance-list" style={{ background: 'var(--card-bg, #1a1d2e)', padding: '20px', borderRadius: '12px', border: '1px solid var(--card-border, #262940)' }}>
            <h2 style={{ marginBottom: '20px', fontSize: '24px', color: 'var(--text-primary, #e8eaf6)', fontWeight: '600', borderBottom: '2px solid var(--accent, #6c47ff)', paddingBottom: '10px' }}>Active Ambulances ({ambulances.length})</h2>
            {ambulances.length === 0 ? (
              <p style={{ color: '#6b7280' }}>No ambulances available</p>
            ) : (
              ambulances.map(amb => {
                const id = amb._id || amb.id
                const isSelected = id === selectedAmbulanceId
                return (
                  <div
                    key={id}
                    className={`ambulance-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => handleMarkerClick({ id })}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && handleMarkerClick({ id })}
                    style={{ cursor: 'pointer', background: isSelected ? 'rgba(108,71,255,0.15)' : 'var(--bg-deep, #0d0f17)', border: `2px solid ${isSelected ? 'var(--accent, #6c47ff)' : 'var(--card-border, #262940)'}`, borderRadius: '8px', padding: '16px', marginBottom: '12px', transition: 'all 0.2s ease' }}
                  >
                    <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                      <strong style={{ fontSize: '18px', color: 'var(--text-primary, #e8eaf6)', fontWeight: '600' }}>{amb.vehicleIdentifier || `Ambulance ${id}`}</strong>
                      <span className="status" style={{ background: 'rgba(108,71,255,0.18)', color: '#a78bfa', padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: '500' }}>{amb.status || 'unknown'}</span>
                    </div>
                    <div className="card-body" style={{ fontSize: '14px', color: 'var(--text-secondary, #8b8fa8)', lineHeight: '1.6' }}>
                      <div>📍 Location: {amb.currentLocation?.address || 'Unknown'}</div>
                      <div>🎯 Assigned: {amb.assignedIncidentId || 'None'}</div>
                      <div>🚗 Type: {amb.vehicleType || 'Standard'}</div>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </>
      )}

      {/* Ambulance Detail Modal */}
      {showDetailModal && (
        <div className="modal-overlay" onClick={handleCloseModal} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ background: 'var(--card-bg, #1a1d2e)', borderRadius: '12px', border: '1px solid var(--card-border, #262940)', boxShadow: '0 24px 48px rgba(0,0,0,0.6)', maxWidth: '500px', width: '90%', maxHeight: '80vh', overflow: 'auto' }}>
            <div className="modal-header" style={{ padding: '20px', borderBottom: '1px solid var(--card-border, #262940)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: '0', fontSize: '20px', fontWeight: '600', color: 'var(--text-primary, #e8eaf6)' }}>{selectedAmbulance?.vehicleIdentifier || selectedAmbulance?._id || 'Ambulance'} Details</h2>
              <button className="modal-close" onClick={handleCloseModal} style={{ border: 'none', background: 'none', fontSize: '24px', cursor: 'pointer', color: 'var(--text-muted, #555870)' }}>✕</button>
            </div>
            <div className="modal-body" style={{ padding: '20px' }}>
              {selectedAmbulance ? (
                <div className="detail-section">
                  <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--card-border, #262940)' }}>
                    <span className="label" style={{ fontWeight: '600', color: 'var(--text-secondary, #8b8fa8)' }}>Status:</span>
                    <span className={`value status-${selectedAmbulance.status || 'unknown'}`} style={{ fontWeight: '500', color: 'var(--accent, #6c47ff)' }}>
                      {selectedAmbulance.status || 'Unknown'}
                    </span>
                  </div>
                  <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--card-border, #262940)' }}>
                    <span className="label" style={{ fontWeight: '600', color: 'var(--text-secondary, #8b8fa8)' }}>Type:</span>
                    <span className="value" style={{ color: 'var(--text-primary, #e8eaf6)' }}>{selectedAmbulance.vehicleType || 'Standard'}</span>
                  </div>
                  <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--card-border, #262940)' }}>
                    <span className="label" style={{ fontWeight: '600', color: 'var(--text-secondary, #8b8fa8)' }}>Vehicle ID:</span>
                    <span className="value" style={{ color: 'var(--text-primary, #e8eaf6)' }}>{selectedAmbulance.vehicleIdentifier || 'N/A'}</span>
                  </div>
                  <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--card-border, #262940)' }}>
                    <span className="label" style={{ fontWeight: '600', color: 'var(--text-secondary, #8b8fa8)' }}>Location:</span>
                    <span className="value" style={{ color: 'var(--text-primary, #e8eaf6)', textAlign: 'right' }}>
                      {selectedAmbulance.currentLocation?.address || 'Not available'}
                    </span>
                  </div>
                  {selectedAmbulance.assignedIncidentId && (
                    <div className="detail-row" style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--card-border, #262940)' }}>
                      <span className="label" style={{ fontWeight: '600', color: 'var(--text-secondary, #8b8fa8)' }}>Assigned Incident:</span>
                      <span className="value" style={{ color: 'var(--text-primary, #e8eaf6)' }}>{selectedAmbulance.assignedIncidentId}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p style={{ color: '#6b7280' }}>No ambulance data available</p>
              )}
            </div>
            <div className="modal-footer" style={{ padding: '20px', borderTop: '1px solid var(--card-border, #262940)', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-primary" onClick={handleCloseModal} style={{ background: 'var(--accent, #6c47ff)', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: '600', fontSize: '14px' }}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default AmbulanceDashboard
