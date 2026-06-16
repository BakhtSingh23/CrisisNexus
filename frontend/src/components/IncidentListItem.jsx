/**
 * Incident List Item Component
 * Displays a single incident in the dashboard list
 * Shows key information and quick action buttons
 */

import React from 'react';
import authorityService from '../services/authorityService';

const IncidentListItem = ({ incident, onView }) => {
  const getTimeAgo = (date) => {
    const now = new Date();
    const incidentDate = new Date(date);
    const diffMs = now - incidentDate;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return incidentDate.toLocaleDateString();
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'reported':
        return 'status-reported';
      case 'verified':
        return 'status-verified';
      case 'dispatched':
        return 'status-dispatched';
      case 'in_progress':
        return 'status-progress';
      case 'completed':
        return 'status-completed';
      case 'cancelled':
        return 'status-cancelled';
      default:
        return 'status-default';
    }
  };

  const getSeverityBadgeClass = (severity) => {
    switch (severity) {
      case 'critical':
        return 'severity-critical';
      case 'high':
        return 'severity-high';
      case 'medium':
        return 'severity-medium';
      case 'low':
        return 'severity-low';
      default:
        return 'severity-default';
    }
  };

  return (
    <div className="incident-item">
      <div className="incident-header">
        <div className="incident-badges">
          <span className={`badge status-badge ${getStatusBadgeClass(incident.status)}`}>
            {authorityService.getStatusLabel(incident.status)}
          </span>
          <span className={`badge severity-badge ${getSeverityBadgeClass(incident.severityLevel)}`}>
            {authorityService.getPriorityLabel(incident.priority || incident.severityLevel)}
          </span>
        </div>
        <span className="incident-time">{getTimeAgo(incident.createdAt)}</span>
      </div>

      <div className="incident-type">
        {authorityService.getIncidentTypeLabel(incident.incidentType)}
      </div>

      <div className="incident-details">
        <div className="detail-row">
          <span className="detail-label">Location:</span>
          <span className="detail-value">{incident.location?.address || 'Unknown'}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Description:</span>
          <span className="detail-value incident-description">
            {incident.description.length > 100
              ? `${incident.description.substring(0, 100)}...`
              : incident.description}
          </span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Victims:</span>
          <span className="detail-value">👥 {incident.victimCount}</span>
        </div>
      </div>

      <div className="incident-meta">
        <div className="meta-item">
          <span className="meta-label">Reported by:</span>
          <span className="meta-value">
            {incident.reportedBy?.name || 'Anonymous'}
          </span>
        </div>
        {incident.assignedAmbulance && (
          <div className="meta-item">
            <span className="meta-label">Ambulance:</span>
            <span className="meta-value">🚑 {incident.assignedAmbulance.identifier}</span>
          </div>
        )}
      </div>

      <div className="incident-actions">
        <button className="btn-view" onClick={onView} title="View details">
          👁️ View Details
        </button>
        {incident.status === 'reported' && (
          <span className="action-hint">Awaiting verification</span>
        )}
        {incident.status === 'verified' && (
          <span className="action-hint">Ready for dispatch</span>
        )}
        {incident.status === 'dispatched' && (
          <span className="action-hint">Ambulance en route</span>
        )}
        {incident.status === 'in_progress' && (
          <span className="action-hint">On scene</span>
        )}
      </div>
    </div>
  );
};

export default IncidentListItem;
