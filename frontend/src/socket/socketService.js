import io from 'socket.io-client'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001'

class SocketService {
  constructor() {
    this.socket = null
    this.connected = false
    this.listeners = {}
  }

  connect(token) {
    return new Promise((resolve, reject) => {
      try {
        this.socket = io(SOCKET_URL, {
          auth: {
            token: token
          },
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: 5
        })

        this.socket.on('connect', () => {
          this.connected = true
          console.log('Socket connected:', this.socket.id)
          resolve(this.socket)
        })

        this.socket.on('connect_error', (error) => {
          console.error('Socket connection error:', error)
          reject(error)
        })

        this.socket.on('disconnect', () => {
          this.connected = false
          console.log('Socket disconnected')
        })
      } catch (error) {
        reject(error)
      }
    })
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
      this.connected = false
    }
  }

  emit(event, data) {
    if (this.socket && this.connected) {
      this.socket.emit(event, data)
    } else {
      console.warn('Socket not connected')
    }
  }

  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback)
      if (!this.listeners[event]) {
        this.listeners[event] = []
      }
      this.listeners[event].push(callback)
    }
  }

  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback)
      if (this.listeners[event]) {
        this.listeners[event] = this.listeners[event].filter(cb => cb !== callback)
      }
    }
  }

  onIncidentReported(callback) {
    this.on('incident_reported', callback)
  }

  onAmbulanceAssigned(callback) {
    this.on('ambulance_assigned', callback)
  }

  onAmbulanceLocationStreaming(callback) {
    this.on('ambulance_location_streaming', callback)
  }

  onHospitalReadinessUpdated(callback) {
    this.on('hospital_readiness_updated', callback)
  }

  sendAmbulanceLocation(data) {
    this.emit('ambulance_location_streaming', data)
  }

  reportIncident(data) {
    this.emit('report_incident', data)
  }

  assignAmbulance(data) {
    this.emit('assign_ambulance', data)
  }

  updateHospitalReadiness(data) {
    this.emit('update_hospital_readiness', data)
  }
}

export default new SocketService()
