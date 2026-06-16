import React, { useState } from 'react';
import { hospitalService } from '../services';

/**
 * Hospital Readiness Component
 * Displays and manages hospital readiness status
 */
const HospitalReadiness = ({ readiness, history, beds, icu, onStatusUpdate }) => {
  const [showForm, setShowForm] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState(readiness);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const statusOptions = [
    { value: 'ready', label: 'Ready', icon: '✓', color: '#10b981' },
    { value: 'limited', label: 'Limited Capacity', icon: '⚠️', color: '#f59e0b' },
    { value: 'overloaded', label: 'Overloaded', icon: '🔴', color: '#ef4444' },
    { value: 'closed', label: 'Closed', icon: '🔒', color: '#6b7280' }
  ];

  const currentStatusOption = statusOptions.find(s => s.value === readiness);

  const handleStatusChange = async () => {
    try {
      if (selectedStatus === readiness && !reason) {
        setError('Please select a different status or provide a reason');
        return;
      }

      setLoading(true);
      setError(null);

      await hospitalService.updateReadinessStatus(
        localStorage.getItem('hospitalId'),
        selectedStatus,
        reason
      );

      setShowForm(false);
      setReason('');
      setSelectedStatus(selectedStatus);
    } catch (err) {
      setError(err.message || 'Failed to update readiness status');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="readiness-card">
      {/* Current Status Display */}
      <div className="card-header">
        <h3>✓ Hospital Readiness Status</h3>
        <div
          className="status-badge large"
          style={{ backgroundColor: currentStatusOption.color }}
        >
          {currentStatusOption.icon} {currentStatusOption.label}
        </div>
      </div>

      {/* Status Overview */}
      <div className="readiness-overview">
        <div className="overview-item">
          <span className="overview-label">Current Status:</span>
          <span className="overview-value" style={{ color: currentStatusOption.color }}>
            {currentStatusOption.label}
          </span>
        </div>
        <div className="overview-item">
          <span className="overview-label">Bed Occupancy:</span>
          <span className="overview-value">{beds.occupancyRate.toFixed(1)}%</span>
        </div>
        <div className="overview-item">
          <span className="overview-label">ICU Occupancy:</span>
          <span className="overview-value">{icu.occupancyRate.toFixed(1)}%</span>
        </div>
      </div>

      {/* Status Recommendation */}
      <div className="status-recommendation">
        <div className="rec-title">📊 Recommended Status:</div>
        <div className="rec-content">
          {beds.occupancyRate >= 90 || icu.occupancyRate >= 90 ? (
            <div className="rec-item critical">
              <span className="rec-icon">🔴</span>
              <span>Hospital is at critical capacity. Consider changing to "Overloaded"</span>
            </div>
          ) : beds.occupancyRate >= 75 || icu.occupancyRate >= 75 ? (
            <div className="rec-item warning">
              <span className="rec-icon">⚠️</span>
              <span>Hospital capacity is limited. Consider changing to "Limited Capacity"</span>
            </div>
          ) : (
            <div className="rec-item normal">
              <span className="rec-icon">✓</span>
              <span>Hospital capacity is normal. Status "Ready" is appropriate</span>
            </div>
          )}
        </div>
      </div>

      {/* Status Management Form */}
      {!showForm ? (
        <button
          className="btn btn-secondary btn-full"
          onClick={() => setShowForm(true)}
        >
          🔧 Change Readiness Status
        </button>
      ) : (
        <div className="status-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-group">
            <label>Select New Status:</label>
            <div className="status-grid">
              {statusOptions.map(option => (
                <button
                  key={option.value}
                  className={`status-option ${selectedStatus === option.value ? 'selected' : ''}`}
                  style={{
                    borderColor: selectedStatus === option.value ? option.color : '#ddd',
                    backgroundColor: selectedStatus === option.value ? `${option.color}15` : 'white'
                  }}
                  onClick={() => setSelectedStatus(option.value)}
                >
                  <div className="option-icon" style={{ color: option.color }}>
                    {option.icon}
                  </div>
                  <div className="option-label">{option.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="reason">Reason for Change (Optional):</label>
            <textarea
              id="reason"
              className="form-input textarea"
              value={reason}
              onChange={(e) => setReason(e.target.value.slice(0, 200))}
              placeholder="e.g., 'Significant medical emergency affecting capacity'"
              rows="3"
            />
            <div className="char-count">{reason.length}/200</div>
          </div>

          <div className="status-preview">
            <div className="preview-item">
              <span>Current:</span>
              <span style={{ color: currentStatusOption.color }}>
                {currentStatusOption.icon} {currentStatusOption.label}
              </span>
            </div>
            <div className="preview-arrow">→</div>
            <div className="preview-item">
              <span>New:</span>
              <span style={{ color: statusOptions.find(s => s.value === selectedStatus).color }}>
                {statusOptions.find(s => s.value === selectedStatus).icon} {statusOptions.find(s => s.value === selectedStatus).label}
              </span>
            </div>
          </div>

          <div className="form-actions">
            <button
              className="btn btn-primary"
              onClick={handleStatusChange}
              disabled={loading || selectedStatus === readiness}
            >
              {loading ? '⏳ Updating...' : '✓ Confirm Status Change'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => {
                setShowForm(false);
                setSelectedStatus(readiness);
                setReason('');
                setError(null);
              }}
            >
              ✕ Cancel
            </button>
          </div>
        </div>
      )}

      {/* Status History */}
      {history.length > 0 && (
        <div className="status-history">
          <h4>📈 Status History</h4>
          <div className="history-list">
            {history.slice(0, 5).map((entry, idx) => {
              const fromStatus = statusOptions.find(s => s.value === entry.previousStatus);
              const toStatus = statusOptions.find(s => s.value === entry.status);
              return (
                <div key={idx} className="history-item">
                  <div className="history-time">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </div>
                  <div className="history-change">
                    <span style={{ color: fromStatus?.color }}>
                      {fromStatus?.icon} {fromStatus?.label}
                    </span>
                    <span className="arrow">→</span>
                    <span style={{ color: toStatus?.color }}>
                      {toStatus?.icon} {toStatus?.label}
                    </span>
                  </div>
                  {entry.reason && (
                    <div className="history-reason">{entry.reason}</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Status Guidelines */}
      <div className="status-guidelines">
        <h4>📋 Status Guidelines</h4>
        <div className="guidelines-list">
          <div className="guideline">
            <span className="guideline-status" style={{ backgroundColor: '#10b981' }}>✓</span>
            <div className="guideline-content">
              <strong>Ready:</strong> All beds available, normal capacity, accepting new patients
            </div>
          </div>
          <div className="guideline">
            <span className="guideline-status" style={{ backgroundColor: '#f59e0b' }}>⚠️</span>
            <div className="guideline-content">
              <strong>Limited Capacity:</strong> 75-89% occupancy, accepting critical cases only
            </div>
          </div>
          <div className="guideline">
            <span className="guideline-status" style={{ backgroundColor: '#ef4444' }}>🔴</span>
            <div className="guideline-content">
              <strong>Overloaded:</strong> 90%+ occupancy, only emergency cases accepted
            </div>
          </div>
          <div className="guideline">
            <span className="guideline-status" style={{ backgroundColor: '#6b7280' }}>🔒</span>
            <div className="guideline-content">
              <strong>Closed:</strong> No new admissions except critical emergencies, maintenance or disaster
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HospitalReadiness;
