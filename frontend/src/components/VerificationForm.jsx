/**
 * Verification Form Component
 * Allows authority to verify incidents and assign priority
 */

import React, { useState } from 'react';
import authorityService from '../services/authorityService';

const VerificationForm = ({ incident, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    priority: 'high',
    notes: '',
    estimatedResponse: 10
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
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

    if (!authorityService.validatePriority(formData.priority)) {
      newErrors.priority = 'Please select a valid priority level';
    }

    if (formData.notes.trim().length > 500) {
      newErrors.notes = 'Notes cannot exceed 500 characters';
    }

    if (formData.estimatedResponse < 1 || formData.estimatedResponse > 180) {
      newErrors.estimatedResponse = 'Response time must be between 1 and 180 minutes';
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

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal-content verification-form" onClick={e => e.stopPropagation()}>
        {/* ===== HEADER ===== */}
        <div className="modal-header">
          <h2>✓ Verify Incident</h2>
          <button className="btn-close" onClick={onCancel}>✕</button>
        </div>

        {/* ===== FORM ===== */}
        <form onSubmit={handleSubmit} className="modal-body">
          {/* === INCIDENT INFO === */}
          <div className="form-section">
            <h3>Incident Information</h3>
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
                <span className="label">Description:</span>
                <span className="value">{incident.description.substring(0, 100)}...</span>
              </div>
              <div className="info-row">
                <span className="label">Victims:</span>
                <span className="value">👥 {incident.victimCount}</span>
              </div>
            </div>
          </div>

          {/* === PRIORITY SELECTION === */}
          <div className="form-section">
            <h3>Priority Level</h3>
            <div className="priority-grid">
              {authorityService.PRIORITY_LEVELS.map(level => (
                <label key={level.value} className="priority-option">
                  <input
                    type="radio"
                    name="priority"
                    value={level.value}
                    checked={formData.priority === level.value}
                    onChange={handleChange}
                  />
                  <span
                    className="priority-label"
                    style={{ borderColor: level.color }}
                  >
                    <strong>{level.label}</strong>
                  </span>
                </label>
              ))}
            </div>
            {errors.priority && <span className="error-message">{errors.priority}</span>}
          </div>

          {/* === ESTIMATED RESPONSE TIME === */}
          <div className="form-section">
            <div className="form-group">
              <label htmlFor="estimatedResponse">
                Estimated Response Time (minutes)
              </label>
              <div className="input-with-range">
                <input
                  type="number"
                  id="estimatedResponse"
                  name="estimatedResponse"
                  value={formData.estimatedResponse}
                  onChange={handleChange}
                  min="1"
                  max="180"
                  className={errors.estimatedResponse ? 'error' : ''}
                />
                <input
                  type="range"
                  name="estimatedResponse"
                  value={formData.estimatedResponse}
                  onChange={handleChange}
                  min="1"
                  max="180"
                  className="range-slider"
                />
                <span className="range-value">{formData.estimatedResponse} min</span>
              </div>
              {errors.estimatedResponse && (
                <span className="error-message">{errors.estimatedResponse}</span>
              )}
            </div>
          </div>

          {/* === VERIFICATION NOTES === */}
          <div className="form-section">
            <div className="form-group">
              <label htmlFor="notes">Verification Notes</label>
              <textarea
                id="notes"
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="Enter any verification notes or observations (optional)..."
                rows="4"
                maxLength="500"
                className={errors.notes ? 'error' : ''}
              />
              <div className="char-count">
                {formData.notes.length}/500
              </div>
              {errors.notes && <span className="error-message">{errors.notes}</span>}
            </div>
          </div>

          {/* === VERIFICATION CHECKLIST === */}
          <div className="form-section">
            <h3>Verification Checklist</h3>
            <div className="checklist">
              <label className="checklist-item">
                <input type="checkbox" defaultChecked disabled />
                <span>Incident details verified with reporter</span>
              </label>
              <label className="checklist-item">
                <input type="checkbox" defaultChecked disabled />
                <span>Location coordinates confirmed</span>
              </label>
              <label className="checklist-item">
                <input type="checkbox" defaultChecked disabled />
                <span>Priority assessment completed</span>
              </label>
              <label className="checklist-item">
                <input type="checkbox" defaultChecked disabled />
                <span>Response resources allocated</span>
              </label>
            </div>
          </div>

          {/* === SUBMIT ERROR === */}
          {errors.submit && (
            <div className="error-message form-error">
              {errors.submit}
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
            disabled={loading}
          >
            {loading ? '⏳ Verifying...' : '✓ Verify & Save'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default VerificationForm;
