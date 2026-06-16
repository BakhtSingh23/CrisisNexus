import React, { useState, useEffect, useMemo } from 'react';
import { hospitalService } from '../services';
import PreArrivalAlerts from '../components/PreArrivalAlerts';
import AmbulanceETA from '../components/AmbulanceETA';
import BedAvailability from '../components/BedAvailability';
import HospitalReadiness from '../components/HospitalReadiness';
import MapView from '../components/MapView';
import '../styles/HospitalDashboard.css';

/**
 * Hospital Dashboard Component
 * Displays real-time patient alerts, ambulance ETAs, bed availability, and hospital readiness
 */
const HospitalDashboard = () => {
  // State
  const [hospitalId] = useState(localStorage.getItem('hospitalId') || ''); // Should come from context
  const [hospital, setHospital] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Pre-arrival alerts
  const [alerts, setAlerts] = useState([]);
  const [newAlerts, setNewAlerts] = useState(0);
  
  // Ambulance ETA data
  const [ambulances, setAmbulances] = useState([]);
  
  // Beds and ICU
  const [beds, setBeds] = useState({
    available: 0,
    total: 0,
    occupied: 0,
    occupancyRate: 0
  });
  
  const [icu, setICU] = useState({
    available: 0,
    total: 0,
    occupied: 0,
    occupancyRate: 0
  });
  
  // Readiness
  const [readiness, setReadiness] = useState('ready');
  const [readinessHistory, setReadinessHistory] = useState([]);
  
  // Stats
  const [stats, setStats] = useState({
    totalAlerts: 0,
    activeAmbulances: 0,
    bedOccupancy: 0,
    icuOccupancy: 0
  });

  const toLatLng = (point) => {
    if (!point) return null;
    if (Array.isArray(point) && point.length === 2) return [point[0], point[1]];
    if (point.coordinates && Array.isArray(point.coordinates) && point.coordinates.length === 2) {
      return [point.coordinates[1], point.coordinates[0]];
    }
    const lat = point.lat ?? point.latitude;
    const lng = point.lng ?? point.longitude;
    if (typeof lat === 'number' && typeof lng === 'number') return [lat, lng];
    return null;
  };

  // Load hospital status
  const loadHospitalStatus = async () => {
    try {
      setLoading(true);
      const data = await hospitalService.getHospitalStatus(hospitalId);
      
      setHospital(data);
      setBeds(data.beds);
      setICU(data.icu);
      setReadiness(data.readiness);
      
      updateStats();
      setError(null);
    } catch (err) {
      console.error('Error loading hospital status:', err);
      setError('Failed to load hospital status. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Update statistics
  const updateStats = () => {
    setStats({
      totalAlerts: alerts.length,
      activeAmbulances: ambulances.length,
      bedOccupancy: beds.occupancyRate,
      icuOccupancy: icu.occupancyRate
    });
  };

  const mapHospitals = useMemo(() => {
    if (!hospital) return [];
    const position = toLatLng(hospital.location || hospital.coords);
    if (!position) return [];

    return [{
      id: hospital._id || 'hospital',
      type: 'hospital',
      position,
      readiness,
      label: 'H',
      popup: (
        <div style={{ minWidth: '160px' }}>
          <strong>{hospital.name || 'Hospital'}</strong>
          <div>Status: {hospitalService.getReadinessLabel(readiness)}</div>
          <div>{hospital.location?.address}</div>
        </div>
      )
    }];
  }, [hospital, readiness]);

  const mapAmbulances = useMemo(() => (
    ambulances
      .map(amb => {
        const position = toLatLng(amb.position || amb.currentLocation || amb.location);
        if (!position) return null;
        return {
          id: amb.ambulanceId || amb._id || amb.id,
          type: 'ambulance',
          position,
          status: amb.status,
          label: 'A',
          popup: (
            <div style={{ minWidth: '140px' }}>
              <strong>{amb.ambulanceId || amb._id || 'Ambulance'}</strong>
              <div>Status: {amb.status || 'unknown'}</div>
              {amb.eta && <div>ETA: {amb.eta} mins</div>}
            </div>
          )
        };
      })
      .filter(Boolean)
  ), [ambulances]);

  const mapCenter = useMemo(() => {
    if (mapHospitals.length > 0) return mapHospitals[0].position;
    if (mapAmbulances.length > 0) return mapAmbulances[0].position;
    return [0, 0];
  }, [mapHospitals, mapAmbulances]);

  // Handle new pre-arrival alert
  const handlePreArrivalAlert = (alertData) => {
    setAlerts(prev => [{
      id: Date.now(),
      ...alertData,
      timestamp: new Date(),
      read: false
    }, ...prev]);
    setNewAlerts(prev => prev + 1);
  };

  // Handle ambulance ETA update
  const handleAmbulanceETA = (etaData) => {
    setAmbulances(prev => {
      const existing = prev.findIndex(a => a.ambulanceId === etaData.ambulanceId);
      if (existing >= 0) {
        const updated = [...prev];
        updated[existing] = { ...updated[existing], ...etaData };
        return updated;
      }
      return [...prev, etaData];
    });
  };

  // Handle bed availability update
  const handleBedUpdate = (bedData) => {
    setBeds({
      available: bedData.availableBeds,
      total: bedData.totalBeds,
      occupied: bedData.occupiedBeds,
      occupancyRate: bedData.occupancyRate
    });
  };

  // Handle ICU availability update
  const handleICUUpdate = (icuData) => {
    setICU({
      available: icuData.availableICUBeds,
      total: icuData.totalICUBeds,
      occupied: icuData.occupiedICUBeds,
      occupancyRate: icuData.icuOccupancyRate
    });
  };

  // Handle readiness update
  const handleReadinessUpdate = (readinessData) => {
    setReadiness(readinessData.status);
    setReadinessHistory(prev => [{
      status: readinessData.status,
      previousStatus: readinessData.previousStatus,
      reason: readinessData.reason,
      timestamp: new Date()
    }, ...prev]);
  };

  // Subscribe to real-time updates
  useEffect(() => {
    if (!hospitalId) return;

    loadHospitalStatus();

    // Subscribe to all hospital updates
    const unsubscribe = hospitalService.subscribeToAllHospitalUpdates(hospitalId, {
      onPatientAlert: handlePreArrivalAlert,
      onETA: handleAmbulanceETA,
      onBeds: handleBedUpdate,
      onICU: handleICUUpdate,
      onReadiness: handleReadinessUpdate
    });

    return () => {
      unsubscribe();
      hospitalService.unsubscribeFromAllHospitalUpdates(hospitalId);
    };
  }, [hospitalId]);

  // Update stats when data changes
  useEffect(() => {
    updateStats();
  }, [alerts, ambulances, beds, icu]);

  // Mark alert as read
  const markAlertAsRead = (alertId) => {
    setAlerts(prev => prev.map(a =>
      a.id === alertId ? { ...a, read: true } : a
    ));
    if (newAlerts > 0) {
      setNewAlerts(newAlerts - 1);
    }
  };

  // Remove alert
  const removeAlert = (alertId) => {
    setAlerts(prev => prev.filter(a => a.id !== alertId));
  };

  if (loading) {
    return (
      <div className="hospital-dashboard">
        <div className="dashboard-loading">
          <div className="spinner"></div>
          <p>Loading hospital dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="hospital-dashboard">
      {/* Header */}
      <div className="dashboard-header">
        <div className="header-content">
          <h1>🏥 Hospital Dashboard</h1>
          <p className="subtitle">{hospital?.name || 'Hospital'} - Real-time Operations Center</p>
        </div>
        <button className="refresh-btn" onClick={loadHospitalStatus} title="Refresh">
          ↻
        </button>
      </div>

      {/* Error Message */}
      {error && (
        <div className="error-message">
          <span>{error}</span>
          <button onClick={loadHospitalStatus}>Retry</button>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="stats-grid">
        <div className="stat-card alerts-stat">
          <div className="stat-icon">🚨</div>
          <div className="stat-content">
            <div className="stat-label">Pre-Arrival Alerts</div>
            <div className="stat-value">{stats.totalAlerts}</div>
            {newAlerts > 0 && <div className="stat-badge">{newAlerts} new</div>}
          </div>
        </div>

        <div className="stat-card ambulances-stat">
          <div className="stat-icon">🚑</div>
          <div className="stat-content">
            <div className="stat-label">Active Ambulances</div>
            <div className="stat-value">{stats.activeAmbulances}</div>
          </div>
        </div>

        <div className="stat-card beds-stat">
          <div className="stat-icon">🛏️</div>
          <div className="stat-content">
            <div className="stat-label">Bed Occupancy</div>
            <div className="stat-value">{beds.occupancyRate.toFixed(1)}%</div>
            <div className="stat-subtext">{beds.available} of {beds.total}</div>
          </div>
        </div>

        <div className="stat-card icu-stat">
          <div className="stat-icon">🏥</div>
          <div className="stat-content">
            <div className="stat-label">ICU Occupancy</div>
            <div className="stat-value">{icu.occupancyRate.toFixed(1)}%</div>
            <div className="stat-subtext">{icu.available} of {icu.total}</div>
          </div>
        </div>

        <div className="stat-card readiness-stat">
          <div className="stat-icon">✓</div>
          <div className="stat-content">
            <div className="stat-label">Hospital Status</div>
            <div className="stat-value" style={{ color: hospitalService.getStatusColor(readiness) }}>
              {hospitalService.getReadinessLabel(readiness)}
            </div>
          </div>
        </div>
      </div>

      {/* Live Map: Hospital readiness + inbound ambulances */}
      <div className="map-section">
        <MapView
          center={mapCenter}
          zoom={13}
          hospitals={mapHospitals}
          ambulances={mapAmbulances}
          enableUserLocation
          autoCenterOnUser={false}
          height="380px"
        />
      </div>

      {/* Main Content Grid */}
      <div className="dashboard-grid">
        {/* Pre-Arrival Alerts Section */}
        <div className="dashboard-section alerts-section">
          <PreArrivalAlerts
            alerts={alerts}
            onMarkRead={markAlertAsRead}
            onRemove={removeAlert}
            newCount={newAlerts}
          />
        </div>

        {/* Ambulance ETA Section */}
        <div className="dashboard-section ambulances-section">
          <AmbulanceETA
            ambulances={ambulances}
            onETAUpdate={handleAmbulanceETA}
          />
        </div>

        {/* Bed Availability Section */}
        <div className="dashboard-section beds-section">
          <BedAvailability
            beds={beds}
            onBedUpdate={handleBedUpdate}
          />
        </div>

        {/* Hospital Readiness Section */}
        <div className="dashboard-section readiness-section">
          <HospitalReadiness
            readiness={readiness}
            history={readinessHistory}
            beds={beds}
            icu={icu}
            onStatusUpdate={handleReadinessUpdate}
          />
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="activity-section">
        <h3>📋 Activity Timeline</h3>
        <div className="timeline">
          {readinessHistory.length === 0 ? (
            <div className="empty-timeline">No status changes recorded</div>
          ) : (
            readinessHistory.map((event, idx) => (
              <div key={idx} className="timeline-item">
                <div className="timeline-time">
                  {hospitalService.formatTimestamp(event.timestamp)}
                </div>
                <div className="timeline-content">
                  <span className="timeline-label">Status changed:</span>
                  <span className="timeline-from">{hospitalService.getReadinessLabel(event.previousStatus)}</span>
                  <span className="timeline-arrow">→</span>
                  <span className="timeline-to" style={{ color: hospitalService.getStatusColor(event.status) }}>
                    {hospitalService.getReadinessLabel(event.status)}
                  </span>
                  {event.reason && <span className="timeline-reason">({event.reason})</span>}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default HospitalDashboard;
