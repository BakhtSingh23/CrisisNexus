/**
 * Ambulance Dispatch Component
 * Allows authority to select and dispatch ambulances to incidents
 */

import React, { useState, useEffect } from 'react';
import authorityService from '../services/authorityService';

const AmbulanceDispatch = ({ incident, onSubmit, onCancel }) => {
  const [ambulances, setAmbulances] = useState([]);
  const [loadingAmbulances, setLoadingAmbulances] = useState(true);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    ambulanceId: '',
    estimatedArrival: 10,
    notes: '',
    paramedicsRequired: 2
  });

  const [loading, setLoading] = useState(false);

  // Load available ambulances
  useEffect(() => {
    const loadAmbulances = async () => {
      setLoadingAmbulances(true);
      try {
        const data = await authorityService.getAvailableAmbulances();
        setAmbulances(Array.isArray(data) ? data : data.ambulances || []);
      } catch (error) {
        setErrors({ ambulances: 'Failed to load available ambulances' });
        console.error('Error loading ambulances:', error);
      } finally {
        setLoadingAmbulances(false);
      }
    };

    loadAmbulances();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'paramedicsRequired' ? parseInt(value) : 
              name === 'estimatedArrival' ? parseInt(value) : 
              value
    }));
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.ambulanceId) {
      newErrors.ambulanceId = 'Please select an ambulance';
    }

    if (formData.estimatedArrival < 1 || formData.estimatedArrival > 180) {
      newErrors.estimatedArrival = 'ETA must be between 1 and 180 minutes';
    }

    if (formData.paramedicsRequired < 1 || formData.paramedicsRequired > 4) {
      newErrors.paramedicsRequired = 'Paramedics required must be between 1 and 4';
    }

    if (formData.notes.length > 500) {
      newErrors.notes = 'Notes cannot exceed 500 characters';
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);

    try {
      await onSubmit(formData);
    } catch (error) {
      setErrors({ submit: error.message });
    } finally {
      setLoading(false);
    }
  };

  const selectedAmbulance = ambulances.find(a => a._id === formData.ambulanceId);

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-content dispatch-form" onClick={e => e.stopPropagation()}>
        {/* ===== HEADER ===== */}
        <div className="modal-header">
          <h2>🚑 Dispatch Ambulance</h2>
          <button className="btn-close" onClick={onCancel}>✕</button>
        </div>

        {/* ===== FORM ===== */}
        <form onSubmit={handleSubmit} className="modal-body">
          {/* === INCIDENT SUMMARY === */}
          <div className="form-section">
            <h3>Incident Summary</h3>
            <div className="info-display">
              <div className="info-row">
                <span className="label">Type:</span>
                <span className="value">
                  {authorityService.getIncidentTypeLabel(incident.incidentType)}
                </span>
              </div>
              <div className="info-row">
                <span className="label">Location:</span>
                <span className="value">{incident.location?.address}</span>
              </div>
              <div className="info-row">
                <span className="label">Severity:</span>
                <span className="value">
                  {authorityService.getPriorityLabel(incident.priority || incident.severityLevel)}
                </span>
              </div>
              <div className="info-row">
                <span className="label">Victims:</span>
                <span className="value">👥 {incident.victimCount}</span>
              </div>
            </div>
          </div>

          {/* === AMBULANCE SELECTION === */}
          <div className="form-section">
            <div className="form-group">
              <label htmlFor="ambulanceId">Select Ambulance</label>

              {loadingAmbulances ? (
                <div className="loading-message">Loading ambulances...</div>
              ) : ambulances.length === 0 ? (
                <div className="error-message">No ambulances available</div>
              ) : (
                <select
                  id="ambulanceId"
                  name="ambulanceId"
                  value={formData.ambulanceId}
                  onChange={handleChange}
                  className={errors.ambulanceId ? 'error' : ''}
                >
                  <option value="">-- Select an ambulance --</option>
                  {ambulances.map(ambulance => (
                    <option key={ambulance._id} value={ambulance._id}>
                      🚑 {ambulance.identifier} - {ambulance.station} 
                      {ambulance.driver ? ` (${ambulance.driver})` : ''}
                    </option>
                  ))}
                </select>
              )}

              {errors.ambulanceId && (
                <span className="error-message">{errors.ambulanceId}</span>
              )}
            </div>

            {/* === SELECTED AMBULANCE DETAILS === */}
            {selectedAmbulance && (
              <div className="ambulance-details">
                <h4>Ambulance Details</h4>
                <div className="details-grid">
                  <div className="detail-item">
                    <span className="label">Identifier:</span>
                    <span className="value">🚑 {selectedAmbulance.identifier}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Station:</span>
                    <span className="value">{selectedAmbulance.station}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Driver:</span>
                    <span className="value">{selectedAmbulance.driver || 'TBD'}</span>
                  </div>
                  <div className="detail-item">
                    <span className="label">Status:</span>
                    <span className="value">
                      {selectedAmbulance.status === 'available' ? '🟢 Available' : '🔴 Busy'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* === ETA & PARAMEDICS === */}
          <div className="form-section">
            <div className="form-row">
              <div className="form-group form-group-half">
                <label htmlFor="estimatedArrival">
                  Estimated Arrival (minutes)
                </label>
                <div className="input-with-range">
                  <input
                    type="number"
                    id="estimatedArrival"
                    name="estimatedArrival"
                    value={formData.estimatedArrival}
                    onChange={handleChange}
                    min="1"
                    max="180"
                    className={errors.estimatedArrival ? 'error' : ''}
                  />
                  <input
                    type="range"
                    name="estimatedArrival"
                    value={formData.estimatedArrival}
                    onChange={handleChange}
                    min="1"
                    max="180"
                    className="range-slider"
                  />
                  <span className="range-value">{formData.estimatedArrival} min</span>
                </div>
                {errors.estimatedArrival && (
                  <span className="error-message">{errors.estimatedArrival}</span>
                )}
              </div>

              <div className="form-group form-group-half">
                <label htmlFor="paramedicsRequired">
                  Paramedics Required
                </label>
                <select
                  id="paramedicsRequired"
                  name="paramedicsRequired"
                  value={formData.paramedicsRequired}
                  onChange={handleChange}
                  className={errors.paramedicsRequired ? 'error' : ''}
                >
                  <option value="1">1 Paramedic</option>
                  <option value="2">2 Paramedics</option>
                  <option value="3">3 Paramedics</option>
                  <option value="4">4 Paramedics</option>
                </select>
                {errors.paramedicsRequired && (
                  <span className="error-message">{errors.paramedicsRequired}</span>
                )}
              </div>
            </div>
          </div>

          {/* === DISPATCH NOTES === */}
          <div className="form-section">
            <div className="form-group">
              <label htmlFor="notes">Dispatch Instructions</label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Enter any special instructions for the ambulance crew (optional)..."
                rows="3"
                maxLength="500"
                className={errors.notes ? 'error' : ''}
              />
              <div className="char-count">
                {formData.notes.length}/500
              </div>
              {errors.notes && <span className="error-message">{errors.notes}</span>}
            </div>
          </div>

          {/* === PRE-DISPATCH CHECKLIST === */}
          <div className="form-section">
            <h3>Pre-Dispatch Checklist</h3>
            <div className="checklist">
              <label className="checklist-item">
                <input type="checkbox" defaultChecked disabled />
                <span>Incident location confirmed</span>
              </label>
              <label className="checklist-item">
                <input type="checkbox" defaultChecked disabled />
                <span>Ambulance assigned and equipped</span>
              </label>
              <label className="checklist-item">
                <input type="checkbox" defaultChecked disabled />
                <span>Route planned and optimized</span>
              </label>
              <label className="checklist-item">
                <input type="checkbox" defaultChecked disabled />
                <span>Paramedics briefed on incident type</span>
              </label>
            </div>
          </div>

          {/* === SUBMIT ERROR === */}
          {errors.submit && (
            <div className="error-message form-error">
              {errors.submit}
            </div>
          )}

          {/* === AMBULANCES ERROR === */}
          {errors.ambulances && (
            <div className="error-message form-error">
              {errors.ambulances}
            </div>
          )}
        </form>

        {/* ===== FOOTER ===== */}
        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-success"
            onClick={handleSubmit}
            disabled={loading || !formData.ambulanceId || loadingAmbulances}
          >
            {loading ? '⏳ Dispatching...' : '🚑 Dispatch Ambulance'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AmbulanceDispatch;
