import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'
import incidentService, { INCIDENT_TYPES, INCIDENT_SEVERITY } from '../services/incidentService'
import '../styles/IncidentReporting.css'

const WIZARD_STEPS = [
  { id: 1, label: 'Type',     icon: '1' },
  { id: 2, label: 'Severity', icon: '2' },
  { id: 3, label: 'Location', icon: '3' },
  { id: 4, label: 'Details',  icon: '4' },
]

const SEVERITY_OPTIONS = [
  { value: 'low',      label: 'Low',      description: 'Minor, non-life-threatening',    icon: '●', color: '#10b981', glow: 'rgba(16,185,129,0.25)' },
  { value: 'medium',   label: 'Medium',   description: 'Moderate, needs attention',       icon: '●', color: '#f59e0b', glow: 'rgba(245,158,11,0.25)' },
  { value: 'high',     label: 'High',     description: 'Serious, immediate response',     icon: '●', color: '#f97316', glow: 'rgba(249,115,22,0.25)' },
  { value: 'critical', label: 'Critical', description: 'Life-threatening emergency',      icon: '●', color: '#ef4444', glow: 'rgba(239,68,68,0.3)'  },
]

function IncidentReporting() {
  const { user } = useAuth()
  const { addNotification } = useNotification()

  const [formData, setFormData] = useState({
    incidentType: '',
    severityLevel: '',
    description: '',
    location: { address: '', coordinates: [] },
    victimCount: 1,
    contactNumber: '',
    additionalInfo: '',
  })

  const [gettingLocation, setGettingLocation] = useState(false)
  const [locationError, setLocationError]     = useState(null)
  const [loading, setLoading]                 = useState(false)
  const [errors, setErrors]                   = useState({})
  const [formStep, setFormStep]               = useState(1) // 1: wizard, 2: review, 3: confirmation
  const [wizardStep, setWizardStep]           = useState(1) // 1-4 within formStep 1
  const [submittedIncident, setSubmittedIncident] = useState(null)
  const [statusUpdates, setStatusUpdates]     = useState([])
  const [unsubscribe, setUnsubscribe]         = useState(null)

  // Get user's location on component mount
  useEffect(() => {
    getCurrentLocation()
  }, [])
  
  // Cleanup socket subscription on unmount
  useEffect(() => {
    return () => {
      if (unsubscribe) {
        unsubscribe()
      }
    }
  }, [unsubscribe])
  
  // Get current geolocation
  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser')
      addNotification('Please enable location services', 'warning')
      return
    }
    
    setGettingLocation(true)
    setLocationError(null)
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords
        setFormData(prev => ({
          ...prev,
          location: {
            ...prev.location,
            coordinates: [longitude, latitude] // [lng, lat] for GeoJSON
          }
        }))
        setGettingLocation(false)
        addNotification('Location detected successfully', 'success')
      },
      (error) => {
        console.error('Geolocation error:', error)
        setGettingLocation(false)
        setLocationError(error.message)
        addNotification('Could not get location. Please enter manually.', 'warning')
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    )
  }

  // Handle form input changes
  const handleFormChange = (e) => {
    const { name, value } = e.target
    if (name === 'address') {
      setFormData(prev => ({ ...prev, location: { ...prev.location, address: value } }))
    } else if (name === 'victimCount') {
      setFormData(prev => ({ ...prev, [name]: Math.max(1, parseInt(value) || 1) }))
    } else {
      setFormData(prev => ({ ...prev, [name]: value }))
    }
    if (errors[name]) setErrors(prev => { const e = { ...prev }; delete e[name]; return e })
  }

  // Full validation
  const validateForm = () => {
    const e = {}
    if (!formData.incidentType)  e.incidentType  = 'Please select an incident type'
    if (!formData.severityLevel) e.severityLevel = 'Please select severity level'
    if (!formData.location.address.trim()) e.address = 'Location address is required'
    if (!formData.location.coordinates || formData.location.coordinates.length !== 2)
      e.coordinates = 'GPS coordinates are required. Click "Get My Location"'
    if (!formData.description.trim()) e.description = 'Please describe the incident'
    if (formData.victimCount < 1) e.victimCount = 'At least 1 person is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  // Wizard step navigation
  const goNextWizard = () => {
    const e = {}
    if (wizardStep === 1 && !formData.incidentType)  e.incidentType  = 'Please select an incident type'
    if (wizardStep === 2 && !formData.severityLevel) e.severityLevel = 'Please select severity level'
    if (wizardStep === 3) {
      if (!formData.location.address.trim()) e.address = 'Location address is required'
      if (!formData.location.coordinates || formData.location.coordinates.length !== 2)
        e.coordinates = 'GPS coordinates are required. Click "Get My Location"'
    }
    if (Object.keys(e).length) { setErrors(e); return }
    setErrors({})
    if (wizardStep < 4) setWizardStep(w => w + 1)
    else if (validateForm()) setFormStep(2)
  }

  const goBackWizard = () => {
    setErrors({})
    if (wizardStep > 1) setWizardStep(w => w - 1)
  }

  // Form submission
  const handleSubmit = async () => {
    setLoading(true)
    try {
      const token    = localStorage.getItem('authToken')
      const userData = localStorage.getItem('userData')
      if (!token || !userData) {
        addNotification('Please login to report an incident', 'error')
        setLoading(false)
        return
      }
      const incidentData = {
        incidentType:   formData.incidentType,
        severityLevel:  formData.severityLevel,
        location:       { coordinates: formData.location.coordinates, address: formData.location.address },
        description:    formData.description,
        victimCount:    formData.victimCount,
        contactNumber:  formData.contactNumber,
        additionalInfo: formData.additionalInfo,
      }
      try {
        const result   = await incidentService.reportIncident(incidentData)
        const incident = result.incident || result
        addNotification(`Incident #${incident.id} reported successfully!`, 'success')
        setSubmittedIncident(incident)
        setFormStep(3)
        const cleanup = incidentService.subscribeToIncidentUpdates(incident.id, (update) => {
          setStatusUpdates(prev => [...prev, { timestamp: new Date(), type: update.type, data: update.data }])
        })
        setUnsubscribe(() => cleanup)
        setFormData({ incidentType: '', severityLevel: '', description: '', location: { address: '', coordinates: [] }, victimCount: 1, contactNumber: '', additionalInfo: '' })
        setErrors({})
        getCurrentLocation()
      } catch (apiError) {
        if (apiError.response?.status === 401) {
          const msg = apiError.response?.data?.message || ''
          if (!msg.toLowerCase().includes('invalid') && !msg.toLowerCase().includes('expired')) {
            addNotification('There was an issue submitting your incident. Please try again.', 'error')
            setLoading(false)
            return
          }
        }
        throw apiError
      }
    } catch (error) {
      if (error.response?.status === 401) {
        const msg = error.response?.data?.message || ''
        if (msg.toLowerCase().includes('invalid') || msg.toLowerCase().includes('expired')) {
          localStorage.removeItem('authToken')
          localStorage.removeItem('userData')
          addNotification('Your session expired. Please login again.', 'error')
          setTimeout(() => window.location.href = '/login', 1000)
          return
        }
      }
      addNotification(error.message || 'Failed to report incident', 'error')
    } finally {
      setLoading(false)
    }
  }

  const getTypeInfo     = (type) => INCIDENT_TYPES.find(t => t.value === type)
  const selectedTypeInfo     = getTypeInfo(formData.incidentType)
  const selectedSeverityInfo = SEVERITY_OPTIONS.find(s => s.value === formData.severityLevel)

  // â”€â”€ Progress bar component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const ProgressBar = ({ current, total }) => (
    <div className="ir-progress">
      <div className="ir-progress-steps">
        {WIZARD_STEPS.map(step => (
          <div key={step.id} className={`ir-progress-step ${current >= step.id ? 'active' : ''} ${current === step.id ? 'current' : ''}`}>
            <div className="ir-step-circle">{current > step.id ? '\u2713' : step.icon}</div>
            <span className="ir-step-label">{step.label}</span>
          </div>
        ))}
      </div>
      <div className="ir-progress-bar-track">
        <div className="ir-progress-bar-fill" style={{ width: `${((current - 1) / (total - 1)) * 100}%` }} />
      </div>
      <p className="ir-progress-counter">Step {current} of {total}</p>
    </div>
  )

  // â”€â”€ Step 1: Type â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const StepIncidentType = () => (
    <div className="ir-step-content">
      <div className="ir-step-header">
        <h2>What type of emergency?</h2>
        <p>Select the category that best describes the situation</p>
      </div>
      <div className="ir-type-grid">
        {INCIDENT_TYPES.map(type => (
          <button key={type.value} type="button"
            className={`ir-type-card ${formData.incidentType === type.value ? 'selected' : ''}`}
            onClick={() => {
              setFormData(prev => ({ ...prev, incidentType: type.value }))
              setErrors(prev => { const e = { ...prev }; delete e.incidentType; return e })
            }}
          >
            <span className="ir-type-icon">{type.icon}</span>
            <span className="ir-type-name">{type.label}</span>
            {formData.incidentType === type.value && <span className="ir-type-check">{'\u2713'}</span>}
          </button>
        ))}
      </div>
      {errors.incidentType && <p className="ir-error">{errors.incidentType}</p>}
    </div>
  )

  // â”€â”€ Step 2: Severity + Count â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const StepSeverity = () => (
    <div className="ir-step-content">
      <div className="ir-step-header">
        <h2>How severe is it?</h2>
        <p>Help responders prioritize the emergency correctly</p>
      </div>
      <div className="ir-severity-grid">
        {SEVERITY_OPTIONS.map(s => (
          <button key={s.value} type="button"
            className={`ir-severity-card ${formData.severityLevel === s.value ? 'selected' : ''}`}
            style={formData.severityLevel === s.value ? { borderColor: s.color, boxShadow: `0 0 0 3px ${s.glow}, 0 8px 24px ${s.glow}` } : {}}
            onClick={() => {
              setFormData(prev => ({ ...prev, severityLevel: s.value }))
              setErrors(prev => { const e = { ...prev }; delete e.severityLevel; return e })
            }}
          >
            <span className="ir-severity-icon">{s.icon}</span>
            <span className="ir-severity-label" style={formData.severityLevel === s.value ? { color: s.color } : {}}>{s.label}</span>
            <span className="ir-severity-desc">{s.description}</span>
          </button>
        ))}
      </div>
      {errors.severityLevel && <p className="ir-error">{errors.severityLevel}</p>}
      <div className="ir-field-group" style={{ marginTop: '28px' }}>
        <label className="ir-label ir-label-required">Number of People Affected</label>
        <div className="ir-counter">
          <button type="button" className="ir-counter-btn" onClick={() => setFormData(p => ({ ...p, victimCount: Math.max(1, p.victimCount - 1) }))}>-</button>
          <input type="number" name="victimCount" min="1" max="999" value={formData.victimCount} onChange={handleFormChange} className="ir-counter-input" />
          <button type="button" className="ir-counter-btn" onClick={() => setFormData(p => ({ ...p, victimCount: p.victimCount + 1 }))}>+</button>
        </div>
        {errors.victimCount && <p className="ir-error">{errors.victimCount}</p>}
      </div>
    </div>
  )

  // â”€â”€ Step 3: Location â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const StepLocation = () => (
    <div className="ir-step-content">
      <div className="ir-step-header">
        <h2>Where is the emergency?</h2>
        <p>Accurate location helps responders arrive faster</p>
      </div>
      <div className={`ir-gps-card ${formData.location.coordinates.length === 2 ? 'detected' : ''}`}>
        <div className="ir-gps-card-left">
          <div className={`ir-gps-dot ${gettingLocation ? 'spinning' : formData.location.coordinates.length === 2 ? 'ok' : 'idle'}`} />
          <div className="ir-gps-info">
            <span className="ir-gps-title">
              {gettingLocation ? 'Detecting your location...' :
               formData.location.coordinates.length === 2 ? 'GPS Coordinates Detected' : 'GPS Not Detected'}
            </span>
            {formData.location.coordinates.length === 2 && (
              <span className="ir-gps-coords">
                {formData.location.coordinates[1].toFixed(6)}, {formData.location.coordinates[0].toFixed(6)}
              </span>
            )}
            {locationError && <span className="ir-gps-error">{locationError}</span>}
          </div>
        </div>
        <button type="button" className="ir-gps-btn" onClick={getCurrentLocation} disabled={gettingLocation}>
          {gettingLocation ? '...' : 'Refresh'}
        </button>
      </div>
      {errors.coordinates && <p className="ir-error">{errors.coordinates}</p>}
      <div className="ir-field-group">
        <label className="ir-label ir-label-required" htmlFor="address">Full Address / Landmark</label>
        <input id="address" type="text" name="address" value={formData.location.address} onChange={handleFormChange}
          placeholder="e.g. 42 MG Road, near City Bank, Hyderabad"
          className={`ir-input ${errors.address ? 'ir-input-error' : ''}`} />
        {errors.address && <p className="ir-error">{errors.address}</p>}
      </div>
    </div>
  )

  // â”€â”€ Step 4: Details â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const StepDetails = () => (
    <div className="ir-step-content">
      <div className="ir-step-header">
        <h2>Describe what happened</h2>
        <p>More detail helps responders prepare before arriving</p>
      </div>
      <div className="ir-field-group">
        <label className="ir-label ir-label-required" htmlFor="description">Incident Description</label>
        <textarea id="description" name="description" value={formData.description} onChange={handleFormChange}
          placeholder="Describe injuries, hazards, number of casualties, current situation..."
          rows="5" maxLength={500}
          className={`ir-textarea ${errors.description ? 'ir-input-error' : ''}`} />
        <span className="ir-char-count">{formData.description.length}/500</span>
        {errors.description && <p className="ir-error">{errors.description}</p>}
      </div>
      <div className="ir-field-group">
        <label className="ir-label" htmlFor="contactNumber">Contact Number <span className="ir-optional">(optional)</span></label>
        <input id="contactNumber" type="tel" name="contactNumber" value={formData.contactNumber}
          onChange={handleFormChange} placeholder="+91 98765 43210" className="ir-input" />
        <small className="ir-hint">Responders may call for more details</small>
      </div>
      <div className="ir-field-group">
        <label className="ir-label" htmlFor="additionalInfo">Additional Info <span className="ir-optional">(optional)</span></label>
        <textarea id="additionalInfo" name="additionalInfo" value={formData.additionalInfo}
          onChange={handleFormChange} placeholder="Access routes, gate codes, specific hazards..."
          rows="2" className="ir-textarea" />
      </div>
    </div>
  )

  // Handle form submission
  // â”€â”€ FORMSTEP 1: Wizard â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (formStep === 1) {
    return (
      <div className="ir-page">
        <div className="ir-container">
          <div className="ir-page-header">
            <div className="ir-page-header-icon">SOS</div>
            <div>
              <h1 className="ir-page-title">Report Emergency Incident</h1>
              <p className="ir-page-subtitle">Help us respond quickly. Please provide accurate information.</p>
            </div>
          </div>
          <ProgressBar current={wizardStep} total={4} />
          <div className="ir-card">
            {wizardStep === 1 && StepIncidentType()}
            {wizardStep === 2 && StepSeverity()}
            {wizardStep === 3 && StepLocation()}
            {wizardStep === 4 && StepDetails()}
            <div className="ir-nav">
              {wizardStep > 1 ? (
                <button type="button" className="ir-btn-back" onClick={goBackWizard}>{'\u2190'} Back</button>
              ) : <div />}
              <button type="button" className={wizardStep === 4 ? 'ir-btn-submit' : 'ir-btn-next'} onClick={goNextWizard} disabled={loading}>
                {wizardStep === 4 ? 'Review Report' : 'Next \u2192'}
              </button>
            </div>
          </div>
          <div className="ir-contacts-card">
            <h3 className="ir-contacts-title">Emergency Hotlines</h3>
            <div className="ir-contacts-grid">
              {[
                { label: 'National Emergency', num: '112' },{ label: 'Ambulance', num: '108' },
                { label: 'Police', num: '100' },{ label: 'Fire Brigade', num: '101' },
                { label: 'Disaster Mgmt', num: '1078' },{ label: 'Women Helpline', num: '1091' },
              ].map(c => (
                <div className="ir-contact-item" key={c.label}>
                  <span className="ir-contact-label">{c.label}</span>
                  <a href={`tel:${c.num}`} className="ir-contact-num">{c.num}</a>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // â”€â”€ FORMSTEP 2: Review â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (formStep === 2) {
    return (
      <div className="ir-page">
        <div className="ir-container">
          <div className="ir-page-header">
            <div className="ir-page-header-icon">&#128269;</div>
            <div>
              <h1 className="ir-page-title">Review Your Report</h1>
              <p className="ir-page-subtitle">Verify all information is correct before submitting</p>
            </div>
          </div>
          <div className="ir-card ir-review-card">
            <div className="ir-review-summary">
              <div className="ir-summary-chip type">
                <span>{selectedTypeInfo?.icon}</span><span>{selectedTypeInfo?.label}</span>
              </div>
              <div className="ir-summary-chip" style={{ borderColor: selectedSeverityInfo?.color, color: selectedSeverityInfo?.color }}>
                <span>{selectedSeverityInfo?.icon}</span><span>{selectedSeverityInfo?.label}</span>
              </div>
              <div className="ir-summary-chip people">
                <span>&#128101;</span><span>{formData.victimCount} {formData.victimCount === 1 ? 'person' : 'people'}</span>
              </div>
            </div>
            <div className="ir-review-sections">
              <div className="ir-review-section">
                <h4 className="ir-review-section-title">Location</h4>
                <p className="ir-review-value">{formData.location.address}</p>
                {formData.location.coordinates.length === 2 && (
                  <p className="ir-review-gps">GPS: {formData.location.coordinates[1].toFixed(6)}, {formData.location.coordinates[0].toFixed(6)}</p>
                )}
              </div>
              <div className="ir-review-section">
                <h4 className="ir-review-section-title">Description</h4>
                <p className="ir-review-value">{formData.description}</p>
              </div>
              {formData.contactNumber && (
                <div className="ir-review-section">
                  <h4 className="ir-review-section-title">Contact</h4>
                  <p className="ir-review-value">{formData.contactNumber}</p>
                </div>
              )}
              {formData.additionalInfo && (
                <div className="ir-review-section">
                  <h4 className="ir-review-section-title">Additional Info</h4>
                  <p className="ir-review-value">{formData.additionalInfo}</p>
                </div>
              )}
            </div>
            <div className="ir-nav">
              <button type="button" className="ir-btn-back" onClick={() => { setFormStep(1); setWizardStep(4) }} disabled={loading}>{'\u2190'} Edit Report</button>
              <button type="button" className="ir-btn-submit ir-btn-submit-glow" onClick={handleSubmit} disabled={loading}>
                {loading ? 'Submitting...' : 'Submit Emergency Report'}
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // â”€â”€ FORMSTEP 3: Confirmation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  if (formStep === 3 && submittedIncident) {
    return (
      <div className="ir-page">
        <div className="ir-container">
          <div className="ir-confirm-card">
            <div className="ir-confirm-icon-wrap">
              <div className="ir-confirm-icon">&#10003;</div>
            </div>
            <h1 className="ir-confirm-title">Report Submitted!</h1>
            <p className="ir-confirm-id">Reference&nbsp;<strong>#{submittedIncident.id}</strong></p>
            <div className="ir-confirm-details">
              <div className="ir-confirm-detail">
                <span className="ir-confirm-detail-label">Status</span>
                <span className="ir-badge ir-badge-info">{submittedIncident.status?.toUpperCase() || 'REPORTED'}</span>
              </div>
              <div className="ir-confirm-detail">
                <span className="ir-confirm-detail-label">Time Reported</span>
                <span className="ir-confirm-detail-value">{new Date(submittedIncident.reportedAt).toLocaleString()}</span>
              </div>
              <div className="ir-confirm-detail">
                <span className="ir-confirm-detail-label">Location</span>
                <span className="ir-confirm-detail-value">{submittedIncident.location?.address}</span>
              </div>
            </div>
          </div>
          <div className="ir-card ir-live-card">
            <div className="ir-live-header">
              <h3>Live Status Updates</h3>
              <span className="ir-live-pulse" />
            </div>
            <div className="ir-timeline">
              <div className="ir-timeline-item">
                <div className="ir-timeline-dot reported" />
                <div className="ir-timeline-content">
                  <span className="ir-timeline-time">Just now</span>
                  <span className="ir-timeline-text">Incident reported to dispatch</span>
                </div>
              </div>
              {statusUpdates.length > 0 ? statusUpdates.map((u, i) => (
                <div key={i} className="ir-timeline-item">
                  <div className={`ir-timeline-dot ${u.type}`} />
                  <div className="ir-timeline-content">
                    <span className="ir-timeline-time">{u.timestamp.toLocaleTimeString()}</span>
                    <span className="ir-timeline-text">
                      {u.type === 'status'    && `Status: ${u.data.status?.toUpperCase()}`}
                      {u.type === 'ambulance' && `Ambulance assigned: ${u.data.ambulanceId}`}
                      {u.type === 'location'  && 'Ambulance en route'}
                    </span>
                  </div>
                </div>
              )) : <p className="ir-timeline-placeholder">Waiting for responders...</p>}
            </div>
            <div className="ir-live-note">You can close this page. Updates will be sent to your contact number.</div>
          </div>
          <div className="ir-card ir-steps-card">
            <h3 className="ir-steps-title">What Happens Next</h3>
            <ol className="ir-steps-list">
              {[
                { head: 'Immediate Response',   body: 'Our dispatch center receives your report instantly.' },
                { head: 'Ambulance Dispatched', body: 'The nearest ambulance is dispatched to your location.' },
                { head: 'Real-Time Updates',    body: "You'll receive status updates as responders are en route." },
                { head: 'On-Scene Care',        body: 'Paramedics will arrive and provide emergency care.' },
              ].map((s, i) => (
                <li key={i} className="ir-steps-item">
                  <div className="ir-steps-num">{i + 1}</div>
                  <div><strong>{s.head}</strong><p>{s.body}</p></div>
                </li>
              ))}
            </ol>
          </div>
          <div className="ir-confirm-actions">
            <button className="ir-btn-submit" onClick={() => { setFormStep(1); setWizardStep(1); setSubmittedIncident(null); setStatusUpdates([]); if (unsubscribe) unsubscribe() }}>
              Report Another Incident
            </button>
            <button className="ir-btn-back" onClick={() => window.history.back()}>{'\u2190'} Back to Dashboard</button>
          </div>
        </div>
      </div>
    )
  }

  return null
}

export default IncidentReporting
