/**
 * Authority Dashboard
 * Real-time incident management interface for emergency authority personnel
 * 
 * Features:
 * - Live incident list with filtering and sorting
 * - Incident details and status tracking
 * - Verification and priority assignment
 * - Ambulance dispatch management
 * - Real-time Socket.IO updates
 * - Responsive design for desktop and tablet
 */

import React, { useState, useEffect, useCallback, useContext, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import authorityService from '../services/authorityService';
import IncidentListItem from '../components/IncidentListItem';
import IncidentDetailModal from '../components/IncidentDetailModal';
import VerificationForm from '../components/VerificationForm';
import AmbulanceDispatch from '../components/AmbulanceDispatch';
import MapView from '../components/MapView';
import '../styles/AuthorityDashboard.css';

const AuthorityDashboard = () => {
  // ==========================================
  // STATE MANAGEMENT
  // ==========================================

  const { user, socket } = useContext(AuthContext);
  const navigate = useNavigate();

  // Incident management
  const [incidents, setIncidents] = useState([]);
  const [filteredIncidents, setFilteredIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // UI state
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showVerificationForm, setShowVerificationForm] = useState(false);
  const [showDispatchForm, setShowDispatchForm] = useState(false);

  // Filters and search
  const [filters, setFilters] = useState({
    status: 'all',
    severity: 'all',
    type: 'all',
    search: ''
  });

  const [liveAmbulances, setLiveAmbulances] = useState([]);

  // Statistics
  const [stats, setStats] = useState({
    total: 0,
    reported: 0,
    verified: 0,
    dispatched: 0,
    completed: 0,
    critical: 0
  });

  // ==========================================
  // INITIAL LOAD & AUTHORIZATION
  // ==========================================

  useEffect(() => {
    // Check authorization
    if (!user) {
      navigate('/login');
      return;
    }

    if (user.role !== 'authority') {
      navigate('/dashboard');
      return;
    }

    // Load initial incidents
    loadIncidents();
  }, [user, navigate]);

  // ==========================================
  // FETCH INCIDENTS
  // ==========================================

  const loadIncidents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await authorityService.getAllIncidents({
        limit: 100,
        page: 1,
        sortBy: 'createdAt',
        order: 'desc'
      });
      setIncidents(data.incidents || data);
      updateStats(data.incidents || data);
    } catch (err) {
      setError(err.message);
      console.error('Failed to load incidents:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // ==========================================
  // FILTERING & SEARCHING
  // ==========================================

  useEffect(() => {
    let result = [...incidents];

    // Apply filters
    if (filters.status !== 'all') {
      result = result.filter(inc => inc.status === filters.status);
    }

    if (filters.severity !== 'all') {
      result = result.filter(inc => inc.severityLevel === filters.severity);
    }

    if (filters.type !== 'all') {
      result = result.filter(inc => inc.incidentType === filters.type);
    }

    // Apply search
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      result = result.filter(inc =>
        inc.description.toLowerCase().includes(searchLower) ||
        inc.location.address.toLowerCase().includes(searchLower) ||
        (inc.reportedBy?.name?.toLowerCase().includes(searchLower)) ||
        inc._id.includes(filters.search)
      );
    }

    setFilteredIncidents(result);
  }, [incidents, filters]);

  // ==========================================
  // REAL-TIME SOCKET.IO UPDATES
  // ==========================================

  useEffect(() => {
    if (!socket) return;

    const handleIncidentUpdate = (data) => {
      if (data.type === 'new') {
        // Add new incident to the list
        setIncidents(prev => [data.incident, ...prev]);
      } else if (data.type === 'updated') {
        // Update existing incident
        setIncidents(prev =>
          prev.map(inc =>
            inc._id === data.incident._id ? data.incident : inc
          )
        );
      } else if (data.type === 'status_changed') {
        // Update incident status
        setIncidents(prev =>
          prev.map(inc =>
            inc._id === data.incidentId
              ? { ...inc, status: data.status, updatedAt: data.timestamp }
              : inc
          )
        );
      } else if (data.type === 'ambulance_updated') {
        // Update ambulance assignment
        setIncidents(prev =>
          prev.map(inc =>
            inc._id === data.incidentId
              ? { ...inc, assignedAmbulance: data.ambulance }
              : inc
          )
        );
      }
    };

    authorityService.subscribeToAllIncidents(socket, handleIncidentUpdate);

    return () => {
      authorityService.unsubscribeFromIncidents(socket);
    };
  }, [socket]);

  // ==========================================
  // INCIDENT ACTIONS
  // ==========================================

  const handleViewDetails = useCallback((incident) => {
    setSelectedIncident(incident);
    setShowDetailModal(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setShowDetailModal(false);
    setShowVerificationForm(false);
    setShowDispatchForm(false);
    setTimeout(() => setSelectedIncident(null), 300);
  }, []);

  const handleVerify = useCallback(async (verificationData) => {
    if (!selectedIncident) return;

    try {
      const updated = await authorityService.verifyIncident(
        selectedIncident._id,
        verificationData
      );

      // Update incident in list
      setIncidents(prev =>
        prev.map(inc =>
          inc._id === selectedIncident._id ? updated : inc
        )
      );

      // Update selected incident
      setSelectedIncident(updated);
      setShowVerificationForm(false);

      // Show success feedback
      alert('✅ Incident verified successfully');
    } catch (err) {
      alert('❌ ' + err.message);
      console.error('Verification failed:', err);
    }
  }, [selectedIncident]);

  const handleDispatch = useCallback(async (dispatchData) => {
    if (!selectedIncident) return;

    try {
      const updated = await authorityService.dispatchAmbulance(
        selectedIncident._id,
        dispatchData.ambulanceId,
        dispatchData
      );

      // Update incident in list
      setIncidents(prev =>
        prev.map(inc =>
          inc._id === selectedIncident._id ? updated : inc
        )
      );

      // Update selected incident
      setSelectedIncident(updated);
      setShowDispatchForm(false);

      // Show success feedback
      alert('✅ Ambulance dispatched successfully');
    } catch (err) {
      alert('❌ ' + err.message);
      console.error('Dispatch failed:', err);
    }
  }, [selectedIncident]);

  const handleStatusChange = useCallback(async (newStatus) => {
    if (!selectedIncident) return;

    try {
      const updated = await authorityService.updateIncidentStatus(
        selectedIncident._id,
        newStatus,
        'Updated via dashboard'
      );

      // Update incident in list
      setIncidents(prev =>
        prev.map(inc =>
          inc._id === selectedIncident._id ? updated : inc
        )
      );

      // Update selected incident
      setSelectedIncident(updated);

      // Show success feedback
      alert('✅ Status updated successfully');
    } catch (err) {
      alert('❌ ' + err.message);
      console.error('Status update failed:', err);
    }
  }, [selectedIncident]);

  // ==========================================
  // HELPER FUNCTIONS
  // ==========================================

  const updateStats = (incidentList) => {
    const newStats = {
      total: incidentList.length,
      reported: incidentList.filter(i => i.status === 'reported').length,
      verified: incidentList.filter(i => i.status === 'verified').length,
      dispatched: incidentList.filter(i => i.status === 'dispatched').length,
      completed: incidentList.filter(i => i.status === 'completed').length,
      critical: incidentList.filter(i => i.severityLevel === 'critical').length
    };
    setStats(newStats);
  };

  const handleFilterChange = (filterName, value) => {
    setFilters(prev => ({
      ...prev,
      [filterName]: value
    }));
  };

  const handleRefresh = () => {
    loadIncidents();
  };

  // ==========================================
  // GEO HELPERS FOR MAP
  // ==========================================

  const toLatLng = useCallback((point) => {
    if (!point) return null;

    if (Array.isArray(point) && point.length === 2) {
      return [point[0], point[1]];
    }

    if (point.coordinates && Array.isArray(point.coordinates) && point.coordinates.length === 2) {
      // GeoJSON order is [lng, lat]
      return [point.coordinates[1], point.coordinates[0]];
    }

    const lat = point.lat ?? point.latitude;
    const lng = point.lng ?? point.longitude;

    if (typeof lat === 'number' && typeof lng === 'number') {
      return [lat, lng];
    }

    return null;
  }, []);

  // ==========================================
  // LIVE AMBULANCE LOCATION UPDATES
  // ==========================================

  useEffect(() => {
    if (!socket) return;

    const handleAmbulanceLocation = (payload) => {
      const position = toLatLng(payload.position || payload.location || payload.coords || {
        latitude: payload.latitude,
        longitude: payload.longitude
      });

      if (!position) return;

      setLiveAmbulances(prev => {
        const existingIndex = prev.findIndex(a => a.id === payload.ambulanceId || a.ambulanceId === payload.ambulanceId);
        const updated = {
          id: payload.ambulanceId,
          ambulanceId: payload.ambulanceId,
          vehicleIdentifier: payload.vehicleIdentifier || payload.code,
          status: payload.status || payload.state,
          assignedIncidentId: payload.assignedIncidentId,
          position
        };

        if (existingIndex >= 0) {
          const next = [...prev];
          next[existingIndex] = { ...next[existingIndex], ...updated };
          return next;
        }

        return [...prev, updated];
      });
    };

    socket.on('ambulance_location_streaming', handleAmbulanceLocation);

    return () => {
      socket.off('ambulance_location_streaming', handleAmbulanceLocation);
    };
  }, [socket, toLatLng]);

  const incidentAmbulances = useMemo(() => {
    return incidents
      .map(inc => inc.assignedAmbulance)
      .filter(Boolean)
      .map(amb => ({
        ...amb,
        id: amb._id || amb.id,
        ambulanceId: amb._id || amb.id,
        position: toLatLng(amb.currentLocation || amb.location)
      }))
      .filter(amb => Array.isArray(amb.position));
  }, [incidents, toLatLng]);

  const mapAmbulances = useMemo(() => {
    const merged = new Map();

    [...incidentAmbulances, ...liveAmbulances].forEach(amb => {
      if (!amb || !Array.isArray(amb.position)) return;
      const key = amb.ambulanceId || amb.id;
      merged.set(key, {
        type: 'ambulance',
        id: key,
        position: amb.position,
        status: amb.status,
        assignedIncidentId: amb.assignedIncidentId,
        label: 'A',
        popup: amb.vehicleIdentifier || `Ambulance ${key}`
      });
    });

    return Array.from(merged.values());
  }, [incidentAmbulances, liveAmbulances]);

  const mapIncidents = useMemo(() => {
    return incidents
      .map(inc => {
        const position = toLatLng(inc.location || inc.coords);
        if (!position) return null;

        return {
          id: inc._id,
          position,
          type: 'incident',
          severity: inc.severityLevel || inc.severity,
          label: inc.severityLevel || inc.severity || 'I',
          popup: (
            <div style={{ minWidth: '180px' }}>
              <strong>{inc.incidentType}</strong>
              <div>{inc.location?.address || 'Unknown address'}</div>
              <div>Status: {inc.status}</div>
              <div>Severity: {inc.severityLevel || inc.severity || 'n/a'}</div>
            </div>
          )
        };
      })
      .filter(Boolean);
  }, [incidents, toLatLng]);

  const mapCenter = useMemo(() => {
    if (mapIncidents.length > 0) return mapIncidents[0].position;
    if (mapAmbulances.length > 0) return mapAmbulances[0].position;
    return [0, 0];
  }, [mapIncidents, mapAmbulances]);

  const handleIncidentMarkerClick = useCallback((marker) => {
    const incident = incidents.find(inc => inc._id === marker.id);
    if (incident) {
      handleViewDetails(incident);
    }
  }, [incidents, handleViewDetails]);

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <div className="authority-dashboard">
      {/* ===== HEADER ===== */}
      <div className="dashboard-header">
        <div className="header-content">
          <h1>🚨 Authority Dashboard</h1>
          <p>Real-Time Incident Management System</p>
        </div>
        <button className="btn-refresh" onClick={handleRefresh} title="Refresh incidents">
          🔄
        </button>
      </div>

      {/* ===== STATISTICS CARDS ===== */}
      <div className="stats-grid">
        <div className="stat-card stat-total">
          <div className="stat-number">{stats.total}</div>
          <div className="stat-label">Total Incidents</div>
        </div>
        <div className="stat-card stat-critical">
          <div className="stat-number">{stats.critical}</div>
          <div className="stat-label">Critical</div>
        </div>
        <div className="stat-card stat-reported">
          <div className="stat-number">{stats.reported}</div>
          <div className="stat-label">Reported</div>
        </div>
        <div className="stat-card stat-verified">
          <div className="stat-number">{stats.verified}</div>
          <div className="stat-label">Verified</div>
        </div>
        <div className="stat-card stat-dispatched">
          <div className="stat-number">{stats.dispatched}</div>
          <div className="stat-label">Dispatched</div>
        </div>
        <div className="stat-card stat-completed">
          <div className="stat-number">{stats.completed}</div>
          <div className="stat-label">Completed</div>
        </div>
      </div>

      {/* ===== FILTERS & SEARCH ===== */}
      <div className="filters-section">
        <div className="search-box">
          <input
            type="text"
            placeholder="🔍 Search by description, location, or ID..."
            value={filters.search}
            onChange={(e) => handleFilterChange('search', e.target.value)}
            className="search-input"
          />
        </div>

        <div className="filter-controls">
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="filter-select"
          >
            <option value="all">All Status</option>
            <option value="reported">Reported</option>
            <option value="verified">Verified</option>
            <option value="dispatched">Dispatched</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={filters.severity}
            onChange={(e) => handleFilterChange('severity', e.target.value)}
            className="filter-select"
          >
            <option value="all">All Severity</option>
            <option value="critical">🔴 Critical</option>
            <option value="high">🟠 High</option>
            <option value="medium">🟡 Medium</option>
            <option value="low">🟢 Low</option>
          </select>

          <select
            value={filters.type}
            onChange={(e) => handleFilterChange('type', e.target.value)}
            className="filter-select"
          >
            <option value="all">All Types</option>
            <option value="medical_emergency">🏥 Medical Emergency</option>
            <option value="road_accident">🚗 Road Accident</option>
            <option value="fire">🔥 Fire</option>
            <option value="natural_disaster">⛈️ Natural Disaster</option>
            <option value="violence_crime">⚠️ Violence/Crime</option>
            <option value="drowning">🌊 Drowning</option>
            <option value="cardiac_arrest">❤️ Cardiac Arrest</option>
            <option value="choking">🫀 Choking</option>
            <option value="poisoning">☠️ Poisoning</option>
            <option value="other">❓ Other</option>
          </select>
        </div>

        {Object.values(filters).some(v => v !== 'all' && v !== '') && (
          <button
            className="btn-clear-filters"
            onClick={() => setFilters({
              status: 'all',
              severity: 'all',
              type: 'all',
              search: ''
            })}
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* ===== ERROR MESSAGE ===== */}
      {error && (
        <div className="error-message">
          <span>⚠️ {error}</span>
          <button onClick={handleRefresh}>Retry</button>
        </div>
      )}

      {/* ===== LOADING STATE ===== */}
      {loading && (
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Loading incidents...</p>
        </div>
      )}

      {/* ===== LIVE INCIDENT & AMBULANCE MAP ===== */}
      <div className="map-section">
        <div className="list-header">
          <h2>Live Map</h2>
          <span className="list-subtitle">Incidents, ambulances, and locations update in real time</span>
        </div>
        <MapView
          center={mapCenter}
          zoom={12}
          incidents={mapIncidents}
          ambulances={mapAmbulances}
          enableUserLocation
          autoCenterOnUser={false}
          height="420px"
          onIncidentClick={handleIncidentMarkerClick}
        />
      </div>

      {/* ===== INCIDENTS LIST ===== */}
      {!loading && filteredIncidents.length > 0 ? (
        <div className="incidents-list">
          <div className="list-header">
            <h2>Incidents ({filteredIncidents.length})</h2>
            <span className="list-subtitle">Real-time updates enabled</span>
          </div>

          <div className="incidents-container">
            {filteredIncidents.map(incident => (
              <IncidentListItem
                key={incident._id}
                incident={incident}
                onView={() => handleViewDetails(incident)}
              />
            ))}
          </div>
        </div>
      ) : !loading ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h2>No Incidents Found</h2>
          <p>Adjust your filters or check back later</p>
        </div>
      ) : null}

      {/* ===== INCIDENT DETAIL MODAL ===== */}
      {showDetailModal && selectedIncident && (
        <IncidentDetailModal
          incident={selectedIncident}
          onClose={handleCloseModal}
          onVerify={() => setShowVerificationForm(true)}
          onDispatch={() => setShowDispatchForm(true)}
          onStatusChange={handleStatusChange}
          socket={socket}
        />
      )}

      {/* ===== VERIFICATION FORM MODAL ===== */}
      {showVerificationForm && selectedIncident && (
        <VerificationForm
          incident={selectedIncident}
          onSubmit={handleVerify}
          onCancel={() => setShowVerificationForm(false)}
        />
      )}

      {/* ===== AMBULANCE DISPATCH MODAL ===== */}
      {showDispatchForm && selectedIncident && (
        <AmbulanceDispatch
          incident={selectedIncident}
          onSubmit={handleDispatch}
          onCancel={() => setShowDispatchForm(false)}
        />
      )}
    </div>
  );
};

export default AuthorityDashboard;
