/**
 * Incident Detail Modal Component
 * Shows comprehensive incident information
 * Provides options for verification, dispatch, and status updates
 */

import React, { useState, useEffect } from 'react';
import authorityService from '../services/authorityService';

const IncidentDetailModal = ({
  incident,
  onClose,
  onVerify,
  onDispatch,
  onStatusChange,
  socket
}) => {
  const [updates, setUpdates] = useState([]);

  useEffect(() => {
    // Subscribe to real-time updates for this specific incident
    if (!socket) return;

    const handleStatusUpdate = (data) => {
      if (data.incidentId === incident._id) {
        setUpdates(prev => [{
          type: 'status',
          message: `Status changed to ${data.status}`,
          timestamp: new Date(data.timestamp),
          ...data
        }, ...prev]);
      }
    };

    const handleAmbulanceUpdate = (data) => {
      if (data.incidentId === incident._id) {
        setUpdates(prev => [{
          type: 'ambulance',
          message: data.message || `Ambulance ${data.ambulanceIdentifier} updated`,
          timestamp: new Date(),
          ...data
        }, ...prev]);
      }
    };

    const handleLocationUpdate = (data) => {
      if (data.incidentId === incident._id) {
        setUpdates(prev => [{
          type: 'location',
          message: `Location updated`,
          timestamp: new Date(data.timestamp),
          ...data
        }, ...prev]);
      }
    };

    socket.on(`incident:${incident._id}:status`, handleStatusUpdate);
    socket.on(`incident:${incident._id}:ambulance`, handleAmbulanceUpdate);
    socket.on(`incident:${incident._id}:location`, handleLocationUpdate);

    return () => {
      socket.off(`incident:${incident._id}:status`);
      socket.off(`incident:${incident._id}:ambulance`);
      socket.off(`incident:${incident._id}:location`);
    };
  }, [socket, incident._id]);

  const getStatusColor = (status) => {
    const colors = {
      reported: '#FFA500',
      verified: '#1E90FF',
      dispatched: '#FF4500',
      in_progress: '#FFD700',
      completed: '#32CD32',
      cancelled: '#808080'
    };
    return colors[status] || '#999999';
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content incident-detail-modal" onClick={e => e.stopPropagation()}>
        {/* ===== HEADER ===== */}
        <div className="modal-header">
          <div className="header-info">
            <h2>{authorityService.getIncidentTypeLabel(incident.incidentType)}</h2>
            <span className="incident-id">ID: {incident._id}</span>
          </div>
          <button className="btn-close" onClick={onClose}>✕</button>
        </div>

        {/* ===== MAIN CONTENT ===== */}
        <div className="modal-body">
          {/* === STATUS & SEVERITY === */}
          <div className="detail-section">
            <h3>Status & Severity</h3>
            <div className="status-grid">
              <div className="status-item">
                <label>Current Status:</label>
                <div className="status-value">
                  <span
                    className="status-badge"
                    style={{ backgroundColor: getStatusColor(incident.status) }}
                  >
                    {authorityService.getStatusLabel(incident.status)}
                  </span>
                </div>
              </div>
              <div className="status-item">
                <label>Severity Level:</label>
                <div className="severity-value">
                  <span className="severity-badge">
                    {authorityService.getPriorityLabel(incident.priority || incident.severityLevel)}
                  </span>
                </div>
              </div>
              <div className="status-item">
                <label>Reported:</label>
                <div>{new Date(incident.createdAt).toLocaleString()}</div>
              </div>
              <div className="status-item">
                <label>Response Time:</label>
                <div>
                  {incident.responseTime
                    ? `${incident.responseTime} minutes`
                    : 'Not yet determined'}
                </div>
              </div>
            </div>
          </div>

          {/* === LOCATION ===*/}
          <div className="detail-section">
            <h3>Location</h3>
            <div className="location-info">
              <div className="location-address">
                📍 {incident.location?.address || 'Unknown location'}
              </div>
              {incident.location?.coordinates && (
                <div className="location-coords">
                  <small>
                    Lat: {incident.location.coordinates[1]?.toFixed(4)}, 
                    Lng: {incident.location.coordinates[0]?.toFixed(4)}
                  </small>
                </div>
              )}
            </div>
          </div>

          {/* === INCIDENT DETAILS ===*/}
          <div className="detail-section">
            <h3>Incident Details</h3>
            <div className="details-grid">
              <div className="detail-item">
                <label>Description:</label>
                <p className="detail-text">{incident.description}</p>
              </div>
              <div className="detail-item">
                <label>Number of Victims:</label>
                <p>👥 {incident.victimCount}</p>
              </div>
              {incident.contactNumber && (
                <div className="detail-item">
                  <label>Contact Number:</label>
                  <p>📞 {incident.contactNumber}</p>
                </div>
              )}
              {incident.additionalInfo && (
                <div className="detail-item">
                  <label>Additional Information:</label>
                  <p className="detail-text">{incident.additionalInfo}</p>
                </div>
              )}
            </div>
          </div>

          {/* === REPORTER ===*/}
          <div className="detail-section">
            <h3>Reporter Information</h3>
            <div className="reporter-info">
              <div className="info-item">
                <label>Reported by:</label>
                <span>{incident.reportedBy?.name || 'Anonymous'}</span>
              </div>
              {incident.reportedBy?.email && (
                <div className="info-item">
                  <label>Email:</label>
                  <span>{incident.reportedBy.email}</span>
                </div>
              )}
            </div>
          </div>

          {/* === AMBULANCE & DISPATCH ===*/}
          {incident.assignedAmbulance && (
            <div className="detail-section">
              <h3>Assigned Ambulance</h3>
              <div className="ambulance-info">
                <div className="info-item">
                  <label>Ambulance:</label>
                  <span>🚑 {incident.assignedAmbulance.identifier}</span>
                </div>
                <div className="info-item">
                  <label>Driver:</label>
                  <span>{incident.assignedAmbulance.driver || 'TBD'}</span>
                </div>
                <div className="info-item">
                  <label>ETA:</label>
                  <span>{incident.dispatchedAt 
                    ? new Date(incident.dispatchedAt).toLocaleTimeString()
                    : 'Not dispatched'
                  }</span>
                </div>
              </div>
            </div>
          )}

          {/* === STATUS HISTORY ===*/}
          {incident.statusHistory && incident.statusHistory.length > 0 && (
            <div className="detail-section">
              <h3>Status History</h3>
              <div className="history-timeline">
                {incident.statusHistory.map((entry, idx) => (
                  <div key={idx} className="timeline-entry">
                    <div className="timeline-dot"></div>
                    <div className="timeline-content">
                      <span className="timeline-status">
                        {authorityService.getStatusLabel(entry.status)}
                      </span>
                      <span className="timeline-time">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                      {entry.notes && <p className="timeline-notes">{entry.notes}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* === REAL-TIME UPDATES ===*/}
          {updates.length > 0 && (
            <div className="detail-section updates-section">
              <h3>📨 Recent Updates ({updates.length})</h3>
              <div className="updates-list">
                {updates.slice(0, 5).map((update, idx) => (
                  <div key={idx} className={`update-item update-${update.type}`}>
                    <span className="update-time">
                      {update.timestamp.toLocaleTimeString()}
                    </span>
                    <span className="update-message">{update.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ===== FOOTER ACTIONS ===== */}
        <div className="modal-footer">
          <div className="footer-left">
            {incident.status === 'reported' && (
              <button className="btn btn-primary" onClick={onVerify}>
                ✓ Verify Incident
              </button>
            )}

            {incident.status === 'verified' && !incident.assignedAmbulance && (
              <button className="btn btn-success" onClick={onDispatch}>
                🚑 Dispatch Ambulance
              </button>
            )}

            {incident.status === 'dispatched' && (
              <button
                className="btn btn-info"
                onClick={() => onStatusChange('in_progress')}
              >
                ▶ Mark In Progress
              </button>
            )}

            {incident.status === 'in_progress' && (
              <button
                className="btn btn-success"
                onClick={() => onStatusChange('completed')}
              >
                ✓ Mark Complete
              </button>
            )}

            {['reported', 'verified', 'dispatched'].includes(incident.status) && (
              <button
                className="btn btn-danger"
                onClick={() => {
                  if (window.confirm('Are you sure you want to cancel this incident?')) {
                    onStatusChange('cancelled');
                  }
                }}
              >
                ✕ Cancel
              </button>
            )}
          </div>

          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default IncidentDetailModal;
