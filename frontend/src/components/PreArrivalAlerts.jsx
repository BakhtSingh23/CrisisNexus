import React, { useState } from 'react';
import { hospitalService } from '../services';

/**
 * Pre-Arrival Alerts Component
 * Displays incoming patient alerts with severity, type, and ETA
 */
const PreArrivalAlerts = ({ alerts, onMarkRead, onRemove, newCount = 0 }) => {
  const [expandedAlert, setExpandedAlert] = useState(null);

  if (alerts.length === 0) {
    return (
      <div className="alerts-card">
        <div className="card-header">
          <h3>🚨 Pre-Arrival Patient Alerts</h3>
          {newCount > 0 && <div className="badge badge-new">{newCount} new</div>}
        </div>
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <p>No incoming patient alerts</p>
        </div>
      </div>
    );
  }

  return (
    <div className="alerts-card">
      <div className="card-header">
        <h3>🚨 Pre-Arrival Patient Alerts ({alerts.length})</h3>
        {newCount > 0 && <div className="badge badge-new">{newCount} new</div>}
      </div>

      <div className="alerts-list">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`alert-item ${alert.read ? 'read' : 'unread'}`}
            onClick={() => setExpandedAlert(expandedAlert === alert.id ? null : alert.id)}
          >
            {/* Alert Header */}
            <div className="alert-header">
              <div className="alert-header-left">
                <div className={`severity-badge severity-${alert.severity}`}>
                  {hospitalService.getSeverityLabel(alert.severity)[0]}
                </div>
                <div className="alert-type">
                  <span className="type-icon">
                    {hospitalService.getIncidentTypeIcon(alert.injuryType)}
                  </span>
                  <span className="type-name">
                    {hospitalService.getIncidentTypeLabel(alert.injuryType)}
                  </span>
                </div>
              </div>
              <div className="alert-header-right">
                <div className="eta-badge">
                  🚑 {hospitalService.formatETATime(alert.eta_minutes)}
                </div>
              </div>
            </div>

            {/* Alert Body - Summary */}
            <div className="alert-body">
              <div className="alert-info-grid">
                <div className="info-item">
                  <span className="info-label">Victims:</span>
                  <span className="info-value">{alert.victimCount} patient{alert.victimCount !== 1 ? 's' : ''}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">ETA:</span>
                  <span className="info-value">{hospitalService.formatETATime(alert.eta_minutes)}</span>
                </div>
                {alert.specialization && (
                  <div className="info-item">
                    <span className="info-label">Specialization:</span>
                    <span className="info-value">{alert.specialization}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Expanded Details */}
            {expandedAlert === alert.id && (
              <div className="alert-details">
                <div className="details-section">
                  <h4>Contact Information</h4>
                  {alert.contactPerson && (
                    <p><strong>Name:</strong> {alert.contactPerson}</p>
                  )}
                  {alert.ambulanceId && (
                    <p><strong>Ambulance ID:</strong> {alert.ambulanceId}</p>
                  )}
                  {alert.incidentId && (
                    <p><strong>Incident ID:</strong> {alert.incidentId}</p>
                  )}
                </div>

                {alert.additionalInfo && (
                  <div className="details-section">
                    <h4>Additional Information</h4>
                    <p>{alert.additionalInfo}</p>
                  </div>
                )}

                <div className="details-section">
                  <h4>Alert Details</h4>
                  <p><strong>Received:</strong> {new Date(alert.timestamp).toLocaleTimeString()}</p>
                  <p><strong>Status:</strong> {alert.read ? 'Read' : 'Unread'}</p>
                </div>

                <div className="alert-actions">
                  {!alert.read && (
                    <button
                      className="btn btn-secondary"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMarkRead(alert.id);
                      }}
                    >
                      ✓ Mark as Read
                    </button>
                  )}
                  <button
                    className="btn btn-danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemove(alert.id);
                    }}
                  >
                    ✕ Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default PreArrivalAlerts;
