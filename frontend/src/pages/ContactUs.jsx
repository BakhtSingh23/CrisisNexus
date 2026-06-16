import { useState } from 'react'
import apiClient from '../services/apiClient'
import './ContactUs.css'

const EMERGENCY_CONTACTS = [
  {
    category: 'Emergency Services',
    icon: '🚨',
    color: '#ff4d6d',
    contacts: [
      { name: 'National Emergency Number', number: '112', desc: 'Single emergency number — Police, Fire & Medical (pan-India)', available: '24/7' },
      { name: 'Police', number: '100', desc: 'Report crimes, law & order emergencies, suspicious activity', available: '24/7' },
      { name: 'Fire Department', number: '101', desc: 'Fire hazards, rescue operations and fire prevention', available: '24/7' },
    ],
  },
  {
    category: 'Medical & Ambulance',
    icon: '🚑',
    color: '#4fc3f7',
    contacts: [
      { name: 'Ambulance (National)', number: '108', desc: 'Free emergency ambulance service across India', available: '24/7' },
      { name: 'AIIMS New Delhi', number: '011-26588500', desc: 'All India Institute of Medical Sciences — trauma & emergency', available: '24/7' },
      { name: 'iCall Mental Health Helpline', number: '9152987821', desc: 'Psychological support & mental health crisis — TISS', available: 'Mon–Sat 8am–10pm' },
    ],
  },
  {
    category: 'Women & Child Safety',
    icon: '🛡️',
    color: '#00d26a',
    contacts: [
      { name: 'Women Helpline (National)', number: '1091', desc: 'Distress helpline for women facing violence or harassment', available: '24/7' },
      { name: 'Childline India', number: '1098', desc: 'Child protection, abuse & rescue — Ministry of WCD', available: '24/7' },
      { name: 'Domestic Violence Helpline', number: '181', desc: 'Support for domestic abuse victims — state-run helpline', available: '24/7' },
    ],
  },
  {
    category: 'Disaster Management',
    icon: '⚠️',
    color: '#ffd166',
    contacts: [
      { name: 'NDMA Helpline', number: '1078', desc: 'National Disaster Management Authority — floods, earthquakes, cyclones', available: '24/7' },
      { name: 'NDRF Control Room', number: '011-24363260', desc: 'National Disaster Response Force — large-scale disaster rescue', available: '24/7' },
      { name: 'Indian Red Cross Society', number: '011-23716441', desc: 'Disaster relief, blood services & humanitarian assistance', available: '24/7' },
    ],
  },
  {
    category: 'CrisisNexus Support',
    icon: '💬',
    color: '#a855f7',
    contacts: [
      { name: 'Platform Support', number: 'support@crisisnexus.io', desc: 'Technical issues, account problems', available: 'Mon–Fri 9am–6pm IST', isEmail: true },
      { name: 'Operations Center', number: '+91-11-2000-0001', desc: 'Escalation for active major incidents', available: '24/7' },
      { name: 'Report a System Issue', number: 'ops@crisisnexus.io', desc: 'Critical platform outages & data issues', available: '24/7', isEmail: true },
    ],
  },
]

export default function ContactUs() {
  const [copied, setCopied] = useState(null)
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' })
  const [formStatus, setFormStatus] = useState(null)

  const handleCopy = (value, id) => {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(id)
      setTimeout(() => setCopied(null), 2000)
    })
  }

  const handleFormSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name || !formData.email || !formData.message) {
      setFormStatus({ type: 'error', text: 'Please fill in all required fields.' })
      return
    }
    setFormStatus({ type: 'loading', text: 'Sending your message…' })
    try {
      const res = await apiClient.post('/contact', formData)
      if (res.data?.success) {
        setFormStatus({ type: 'success', text: '✅ ' + res.data.message })
        setFormData({ name: '', email: '', subject: '', message: '' })
      } else {
        setFormStatus({ type: 'error', text: res.data?.message || 'Failed to send message.' })
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Network error. Please try again.'
      setFormStatus({ type: 'error', text: msg })
    }
  }

  return (
    <div className="contact-page">
      {/* Header */}
      <div className="contact-header">
        <div className="contact-header-icon">📞</div>
        <div>
          <h1>Emergency Contacts & Support</h1>
          <p>Reach the right service instantly — critical numbers available 24/7</p>
        </div>
      </div>

      {/* Emergency Banner */}
      <div className="contact-emergency-banner">
        <span className="contact-banner-pulse" />
        <strong>LIFE-THREATENING EMERGENCY?</strong>
        &nbsp;Call&nbsp;
        <a href="tel:112" className="contact-banner-number">112</a>
        &nbsp;(National Emergency Number) immediately.
      </div>

      {/* Contact Categories */}
      <div className="contact-categories">
        {EMERGENCY_CONTACTS.map((cat) => (
          <div key={cat.category} className="contact-category-card">
            <div className="contact-category-header" style={{ borderLeftColor: cat.color }}>
              <span className="contact-category-icon">{cat.icon}</span>
              <h2>{cat.category}</h2>
            </div>

            <div className="contact-list">
              {cat.contacts.map((c) => {
                const id = `${cat.category}-${c.number}`
                return (
                  <div key={id} className="contact-item">
                    <div className="contact-item-info">
                      <div className="contact-item-name">{c.name}</div>
                      <div className="contact-item-desc">{c.desc}</div>
                      <div className="contact-item-available">
                        <span className="available-dot" />
                        {c.available}
                      </div>
                    </div>

                    <div className="contact-item-actions">
                      <div className="contact-number" style={{ color: cat.color }}>
                        {c.number}
                      </div>
                      <div className="contact-item-btns">
                        {c.isEmail ? (
                          <a href={`mailto:${c.number}`} className="contact-btn contact-btn-call">
                            ✉️ Email
                          </a>
                        ) : (
                          <a href={`tel:${c.number.replace(/\D/g, '')}`} className="contact-btn contact-btn-call">
                            📞 Call
                          </a>
                        )}
                        <button
                          className={`contact-btn contact-btn-copy${copied === id ? ' copied' : ''}`}
                          onClick={() => handleCopy(c.number, id)}
                        >
                          {copied === id ? '✅ Copied' : '📋 Copy'}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Contact Form */}
      <div className="contact-form-card">
        <div className="contact-form-header">
          <span>📝</span>
          <div>
            <h2>Send Us a Message</h2>
            <p>Non-urgent inquiries — our team responds within 24 hours</p>
          </div>
        </div>

        <form onSubmit={handleFormSubmit} className="contact-form">
          <div className="contact-form-grid">
            <div className="contact-form-field">
              <label>Full Name *</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                placeholder="Your name"
              />
            </div>
            <div className="contact-form-field">
              <label>Email Address *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                placeholder="you@example.com"
              />
            </div>
            <div className="contact-form-field contact-form-full">
              <label>Subject</label>
              <input
                type="text"
                value={formData.subject}
                onChange={(e) => setFormData((p) => ({ ...p, subject: e.target.value }))}
                placeholder="Brief description of your inquiry"
              />
            </div>
            <div className="contact-form-field contact-form-full">
              <label>Message *</label>
              <textarea
                rows={5}
                value={formData.message}
                onChange={(e) => setFormData((p) => ({ ...p, message: e.target.value }))}
                placeholder="Describe your issue or question…"
              />
            </div>
          </div>

          {formStatus && (
            <div className={`contact-form-status ${formStatus.type}`}>{formStatus.text}</div>
          )}

          <button type="submit" className="contact-submit-btn" disabled={formStatus?.type === 'loading'}>
            {formStatus?.type === 'loading' ? 'Sending…' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  )
}
