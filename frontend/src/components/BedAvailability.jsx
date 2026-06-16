import React, { useState } from 'react';
import { hospitalService } from '../services';

/**
 * Bed Availability Component
 * Displays and manages bed availability for general and ICU beds
 */
const BedAvailability = ({ beds, onBedUpdate }) => {
  const [action, setAction] = useState(''); // 'occupy' or 'release'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const occupancyStatus = hospitalService.getOccupancyStatus(beds.occupancyRate);

  const handleBedAction = async (bedAction) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await hospitalService.updateBedAvailability(
        localStorage.getItem('hospitalId'),
        bedAction
      );
      
      onBedUpdate(result);
      setSuccess(`Bed successfully ${bedAction === 'occupy' ? 'occupied' : 'released'}`);
      
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err.message || 'Failed to update bed availability');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="beds-card">
      <div className="card-header">
        <h3>🛏️ Bed Management</h3>
        <div className={`status-badge ${occupancyStatus.status}`}>
          {occupancyStatus.label}
        </div>
      </div>

      {/* Bed Stats */}
      <div className="bed-stats">
        <div className="bed-stat">
          <div className="stat-title">Available</div>
          <div className="stat-number available">{beds.available}</div>
        </div>
        <div className="bed-stat">
          <div className="stat-title">Occupied</div>
          <div className="stat-number occupied">{beds.occupied}</div>
        </div>
        <div className="bed-stat">
          <div className="stat-title">Total</div>
          <div className="stat-number total">{beds.total}</div>
        </div>
      </div>

      {/* Occupancy Visualization */}
      <div className="occupancy-section">
        <div className="occupancy-label">
          <span>Occupancy Rate</span>
          <span className="occupancy-percent">{beds.occupancyRate.toFixed(1)}%</span>
        </div>
        <div className="occupancy-bar">
          <div
            className={`occupancy-fill ${occupancyStatus.status}`}
            style={{ width: `${Math.min(beds.occupancyRate, 100)}%` }}
          ></div>
        </div>
        <div className="occupancy-scale">
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>
      </div>

      {/* Warnings */}
      {beds.occupancyRate >= 90 && (
        <div className="warning-box critical">
          <span className="warning-icon">⚠️</span>
          <span className="warning-text">Critical: Bed availability is critically low!</span>
        </div>
      )}
      {beds.occupancyRate >= 75 && beds.occupancyRate < 90 && (
        <div className="warning-box warning">
          <span className="warning-icon">⚠️</span>
          <span className="warning-text">Warning: Bed availability is limited</span>
        </div>
      )}
      {beds.available === 0 && (
        <div className="warning-box critical">
          <span className="warning-icon">🔴</span>
          <span className="warning-text">No beds available</span>
        </div>
      )}

      {/* Error/Success Messages */}
      {error && <div className="error-message">{error}</div>}
      {success && <div className="success-message">{success}</div>}

      {/* Action Form */}
      <div className="bed-actions">
        {!showForm ? (
          <>
            <button
              className="btn btn-secondary btn-full"
              onClick={() => setShowForm(true)}
            >
              📊 Update Bed Status
            </button>
          </>
        ) : (
          <div className="action-form">
            <div className="form-group">
              <label>Bed Action:</label>
              <div className="button-group">
                <button
                  className={`btn ${action === 'occupy' ? 'btn-danger' : 'btn-outline'}`}
                  onClick={() => setAction('occupy')}
                >
                  🔴 Patient Admitted
                </button>
                <button
                  className={`btn ${action === 'release' ? 'btn-success' : 'btn-outline'}`}
                  onClick={() => setAction('release')}
                >
                  🟢 Patient Discharged
                </button>
              </div>
            </div>

            {action && (
              <div className="action-preview">
                {action === 'occupy' ? (
                  <p>
                    Available beds: <strong>{beds.available}</strong> → <strong>{Math.max(0, beds.available - 1)}</strong>
                  </p>
                ) : (
                  <p>
                    Available beds: <strong>{beds.available}</strong> → <strong>{Math.min(beds.total, beds.available + 1)}</strong>
                  </p>
                )}
              </div>
            )}

            <div className="form-actions">
              {action && (
                <button
                  className={`btn ${action === 'occupy' ? 'btn-danger' : 'btn-success'}`}
                  onClick={() => handleBedAction(action)}
                  disabled={loading}
                >
                  {loading ? '⏳ Updating...' : `✓ Confirm ${action === 'occupy' ? 'Admission' : 'Discharge'}`}
                </button>
              )}
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowForm(false);
                  setAction('');
                  setError(null);
                }}
              >
                ✕ Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Quick Stats */}
      <div className="quick-stats">
        <div className="quick-stat">
          <span className="stat-label">Beds per hour:</span>
          <span className="stat-value">~5 avg</span>
        </div>
        <div className="quick-stat">
          <span className="stat-label">Avg stay:</span>
          <span className="stat-value">2-3 days</span>
        </div>
      </div>
    </div>
  );
};

export default BedAvailability;
