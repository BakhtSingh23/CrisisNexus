import { useState, useEffect } from 'react'
import { hospitalApiService } from '../services'

function HospitalManagement() {
  const [hospitals, setHospitals] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchHospitals()
  }, [])

  const fetchHospitals = async () => {
    try {
      const hospitalsData = await hospitalApiService.getHospitals()
      setHospitals(hospitalsData)
    } catch (err) {
      setError('Failed to fetch hospitals')
    } finally {
      setLoading(false)
    }
  }

  if (loading) return <div>Loading hospitals...</div>
  if (error) return <div className="error">{error}</div>

  return (
    <div className="hospital-management">
      <h1>Hospital Management</h1>
      
      {hospitals.length === 0 ? (
        <p>No hospitals available</p>
      ) : (
        <div className="hospital-list">
          {hospitals.map(hospital => (
            <div key={hospital._id} className="hospital-card">
              <h3>{hospital.name}</h3>
              <p>Address: {hospital.location?.address}</p>
              <p>Total Beds: {hospital.totalBeds}</p>
              <p>ICU Beds: {hospital.icuBeds}</p>
              <p>Status: {hospital.readinessStatus}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default HospitalManagement
