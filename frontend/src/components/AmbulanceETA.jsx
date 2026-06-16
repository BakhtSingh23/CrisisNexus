import React, { useState, useEffect } from 'react';
import { hospitalService } from '../services';

/**
 * Ambulance ETA Component
 * Displays incoming ambulances with estimated arrival times
 */
const AmbulanceETA = ({ ambulances, onETAUpdate }) => {
  const [sortBy, setSortBy] = useState('eta'); // eta, status, id

  const sortedAmbulances = [...ambulances].sort((a, b) => {
    if (sortBy === 'eta') {
      return (a.etaMinutes || 999) - (b.etaMinutes || 999);
    } else if (sortBy === 'status') {
      return (a.status || '').localeCompare(b.status || '');
    }
    return 0;
  });

  if (ambulances.length === 0) {
    return (
      <div className="eta-card">
        <div className="card-header">
          <h3>🚑 Incoming Ambulances</h3>
        </div>
        <div className="empty-state">
          <div className="empty-icon">🚑</div>
          <p>No incoming ambulances</p>
        </div>
      </div>
    );
  }

  return (
    <div className="eta-card">
      <div className="card-header">
        <h3>🚑 Incoming Ambulances ({ambulances.length})</h3>
        <div className="sort-controls">
          <label>Sort by:</label>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select"
          >
            <option value="eta">ETA (Closest First)</option>
            <option value="status">Status</option>
            <option value="id">ID</option>
          </select>
        </div>
      </div>

      <div className="ambulances-list">
        {sortedAmbulances.map((ambulance) => (
          <div key={ambulance.ambulanceId} className="ambulance-item">
            {/* Ambulance Header */}
            <div className="ambulance-header">
              <div className="ambulance-id">
                <span className="ambulance-icon">🚑</span>
                <span className="id-text">{ambulance.ambulanceId}</span>
              </div>
              <div className="eta-display">
                <span className="eta-time">
                  {hospitalService.formatETATime(ambulance.etaMinutes || 0)}
                </span>
              </div>
            </div>

            {/* Ambulance Status Bar */}
            <div className="ambulance-status-bar">
              <div className={`status-badge status-${ambulance.status?.toLowerCase() || 'en-route'}`}>
                {ambulance.status || 'En Route'}
              </div>
              
              {ambulance.incidentId && (
                <div className="incident-ref">
                  Incident: {ambulance.incidentId.slice(0, 8)}...
                </div>
              )}
            </div>

            {/* Ambulance Details */}
            <div className="ambulance-details">
              <div className="detail-row">
                <span className="detail-label">ETA:</span>
                <span className="detail-value">
                  {ambulance.etaMinutes ? hospitalService.formatETATime(ambulance.etaMinutes) : 'Unknown'}
                </span>
              </div>

              {ambulance.location && (
                <div className="detail-row">
                  <span className="detail-label">Location:</span>
                  <span className="detail-value">
                    {typeof ambulance.location === 'string'
                      ? ambulance.location
                      : `${ambulance.location.latitude?.toFixed(4)}, ${ambulance.location.longitude?.toFixed(4)}`
                    }
                  </span>
                </div>
              )}

              {ambulance.lastUpdate && (
                <div className="detail-row">
                  <span className="detail-label">Last Update:</span>
                  <span className="detail-value">
                    {hospitalService.formatTimestamp(ambulance.lastUpdate)}
                  </span>
                </div>
              )}
            </div>

            {/* ETA Progress Bar */}
            <div className="eta-progress-section">
              <div className="progress-label">
                <span>Time to Arrival</span>
                <span className="progress-value">
                  {ambulance.etaMinutes ? `${ambulance.etaMinutes} min` : '-'}
                </span>
              </div>
              <div className="progress-bar">
                <div
                  className={`progress-fill ${getETAUrgency(ambulance.etaMinutes)}`}
                  style={{
                    width: `${Math.min((30 - (ambulance.etaMinutes || 30)) / 30 * 100, 100)}%`
                  }}
                ></div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// Helper to determine urgency color
function getETAUrgency(minutes) {
  if (!minutes) return 'normal';
  if (minutes <= 5) return 'critical';
  if (minutes <= 10) return 'warning';
  if (minutes <= 20) return 'caution';
  return 'normal';
}

export default AmbulanceETA;
