/**
 * ============================================
 * AMBULANCE DISPATCH SIMULATION HOOK
 * ============================================
 *
 * Powers the ambulance dispatch simulation on the Ambulance Dashboard.
 *
 * This hook uses REAL incident locations — no random coordinate generation.
 *
 * Flow:
 *   1. Listen for real incidents via socket ("incident_created") and API.
 *   2. When an incident is received / the user clicks "Simulate Incident":
 *      a. Extract the exact lat/lng from the incident object.
 *      b. Place a red pulsing marker at the real coordinates.
 *      c. Find the nearest idle/available ambulance via Haversine distance.
 *      d. Animate ambulance marker step-by-step toward that location.
 *      e. Show ETA countdown + route polyline.
 *      f. On arrival → marker turns green, "Ambulance Arrived" banner.
 *
 * All simulation state lives inside this hook – no global side-effects.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { getIncidents } from '../services/incidentApiService'

// ─── Haversine distance (km) ────────────────────────────────────────────────
const toRad = (deg) => (deg * Math.PI) / 180

export const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371 // Earth radius in km
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// ─── Helper: extract [lat, lng] from an incident object (many shapes) ───────
const resolveIncidentLatLng = (incident) => {
  if (!incident) return null

  // 1. Direct lat/lng fields (flat shape)
  const directLat = incident.lat ?? incident.latitude
  const directLng = incident.lng ?? incident.longitude
  if (typeof directLat === 'number' && typeof directLng === 'number') {
    return [directLat, directLng]
  }

  // 2. GeoJSON `location.coordinates: [lng, lat]`
  if (incident.location) {
    const loc = incident.location
    if (Array.isArray(loc.coordinates) && loc.coordinates.length === 2) {
      // GeoJSON stores [longitude, latitude]
      return [loc.coordinates[1], loc.coordinates[0]]
    }
    const locLat = loc.lat ?? loc.latitude
    const locLng = loc.lng ?? loc.longitude
    if (typeof locLat === 'number' && typeof locLng === 'number') {
      return [locLat, locLng]
    }
  }

  // 3. Plain array `position: [lat, lng]`
  if (Array.isArray(incident.position) && incident.position.length === 2) {
    return incident.position
  }

  // 4. coords shorthand
  if (incident.coords) {
    if (Array.isArray(incident.coords) && incident.coords.length === 2) return incident.coords
    const cLat = incident.coords.lat ?? incident.coords.latitude
    const cLng = incident.coords.lng ?? incident.coords.longitude
    if (typeof cLat === 'number' && typeof cLng === 'number') return [cLat, cLng]
  }

  return null
}

// ─── Helper: extract [lat, lng] from ambulance location ─────────────────────
const toLatLng = (point) => {
  if (!point) return null
  if (Array.isArray(point) && point.length === 2) return point
  if (point.coordinates && Array.isArray(point.coordinates) && point.coordinates.length === 2) {
    return [point.coordinates[1], point.coordinates[0]]
  }
  const lat = point.lat ?? point.latitude
  const lng = point.lng ?? point.longitude
  if (typeof lat === 'number' && typeof lng === 'number') return [lat, lng]
  return null
}

// ─── Constants ──────────────────────────────────────────────────────────────
const MOVE_INTERVAL_MS = 1200        // how often the ambulance position updates
const TOTAL_STEPS = 25               // number of interpolation steps to reach incident

// ─── Find the nearest *available* ambulance ─────────────────────────────────
const findNearestAmbulance = (ambulances, incidentLat, incidentLng) => {
  let nearest = null
  let minDist = Infinity

  for (const amb of ambulances) {
    // Only consider ambulances that are idle / available
    const status = (amb.status || '').toLowerCase()
    if (status !== 'idle' && status !== 'available') continue

    const pos = toLatLng(amb.position || amb.currentLocation || amb.location)
    if (!pos) continue

    const d = haversineDistance(pos[0], pos[1], incidentLat, incidentLng)
    if (d < minDist) {
      minDist = d
      nearest = { ...amb, _resolvedPosition: pos }
    }
  }

  return nearest
}

// ─── Hook ───────────────────────────────────────────────────────────────────
export default function useDemoSimulation(ambulances, mapCenter, socket) {
  // Incidents currently shown on the map (real incidents, not random)
  const [demoIncidents, setDemoIncidents] = useState([])
  // Ambulance position overrides keyed by ambulance id
  const [ambulanceOverrides, setAmbulanceOverrides] = useState({})
  // Route polylines: { ambulanceId, points: [[lat,lng]...] }
  const [routeLines, setRouteLines] = useState([])
  // ETA info: { ambulanceId, secondsRemaining, totalSeconds }
  const [etaInfo, setEtaInfo] = useState({})
  // Arrival banners: [{ incidentId, ambulanceId, message }]
  const [arrivals, setArrivals] = useState([])
  // Active simulation flag (to prevent double-clicks)
  const [simulating, setSimulating] = useState(false)

  const timerRef = useRef(null)

  // Clean up interval on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  // ── Core dispatch logic — drives ambulance toward a REAL incident ───────
  const dispatchToIncident = useCallback(
    (incident) => {
      if (simulating) return
      if (!incident) {
        console.warn('[Simulation] dispatchToIncident called with no incident')
        return
      }

      const targetLat = incident.latitude
      const targetLng = incident.longitude

      if (typeof targetLat !== 'number' || typeof targetLng !== 'number') {
        console.error('[Simulation] Incident has no valid lat/lng:', incident)
        return
      }

      console.log('🚨 Incident Coordinates:', targetLat, targetLng)
      console.log('🎯 Ambulance Target:', targetLat, targetLng)

      setSimulating(true)

      // Ensure the incident marker is on the map
      setDemoIncidents((prev) => {
        if (prev.some((i) => i.id === incident.id)) return prev
        return [...prev, incident]
      })

      // Emit socket event if available
      if (socket) {
        try {
          socket.emit('incident:reported', incident)
        } catch {
          /* socket may not support this event yet */
        }
      }

      // Find nearest ambulance
      const nearest = findNearestAmbulance(ambulances, targetLat, targetLng)
      if (!nearest) {
        console.warn('[Simulation] No available ambulance found')
        setSimulating(false)
        return
      }

      const ambId = nearest._id || nearest.id
      const startPos = nearest._resolvedPosition
      const endPos = [targetLat, targetLng]

      console.log(`🚑 Dispatching ${ambId} from [${startPos}] → [${endPos}]`)

      // Emit assignment event
      if (socket) {
        try {
          socket.emit('ambulance:assigned', {
            ambulanceId: ambId,
            incidentId: incident.id,
            from: startPos,
            to: endPos,
          })
        } catch { /* */ }
      }

      // Build interpolation path
      const steps = []
      for (let i = 0; i <= TOTAL_STEPS; i++) {
        const t = i / TOTAL_STEPS
        steps.push([
          startPos[0] + (endPos[0] - startPos[0]) * t,
          startPos[1] + (endPos[1] - startPos[1]) * t,
        ])
      }

      // Route polyline
      setRouteLines((prev) => [
        ...prev,
        { ambulanceId: ambId, incidentId: incident.id, points: [startPos, endPos] },
      ])

      // ETA setup
      const totalSeconds = Math.round((TOTAL_STEPS * MOVE_INTERVAL_MS) / 1000)
      setEtaInfo((prev) => ({
        ...prev,
        [ambId]: { secondsRemaining: totalSeconds, totalSeconds, incidentId: incident.id },
      }))

      // Animate
      let stepIdx = 0
      timerRef.current = setInterval(() => {
        stepIdx++

        if (stepIdx >= steps.length) {
          // ── Arrived ───────────────────────────────────────────────
          clearInterval(timerRef.current)
          timerRef.current = null

          // Mark incident as resolved
          setDemoIncidents((prev) =>
            prev.map((inc) =>
              inc.id === incident.id ? { ...inc, status: 'resolved' } : inc
            )
          )

          // Clear ETA
          setEtaInfo((prev) => {
            const copy = { ...prev }
            delete copy[ambId]
            return copy
          })

          // Arrival banner
          setArrivals((prev) => [
            ...prev,
            { incidentId: incident.id, ambulanceId: ambId, message: 'Ambulance Arrived' },
          ])

          // Emit arrival
          if (socket) {
            try {
              socket.emit('ambulance:arrived', {
                ambulanceId: ambId,
                incidentId: incident.id,
              })
            } catch { /* */ }
          }

          setSimulating(false)

          // Auto-clear arrival banner after 6s
          setTimeout(() => {
            setArrivals((prev) => prev.filter((a) => a.incidentId !== incident.id))
            setRouteLines((prev) => prev.filter((r) => r.incidentId !== incident.id))
            setAmbulanceOverrides((prev) => {
              const copy = { ...prev }
              delete copy[ambId]
              return copy
            })
            setDemoIncidents((prev) => prev.filter((inc) => inc.id !== incident.id))
          }, 6000)

          return
        }

        // ── In transit ────────────────────────────────────────────
        const newPos = steps[stepIdx]
        setAmbulanceOverrides((prev) => ({ ...prev, [ambId]: newPos }))

        // Update ETA countdown
        const remaining = Math.max(
          0,
          Math.round(((TOTAL_STEPS - stepIdx) * MOVE_INTERVAL_MS) / 1000)
        )
        setEtaInfo((prev) => ({
          ...prev,
          [ambId]: { ...prev[ambId], secondsRemaining: remaining },
        }))

        // Emit position update
        if (socket) {
          try {
            socket.emit('ambulance:position_update', {
              ambulanceId: ambId,
              latitude: newPos[0],
              longitude: newPos[1],
              incidentId: incident.id,
            })
          } catch { /* */ }
        }
      }, MOVE_INTERVAL_MS)
    },
    [ambulances, simulating, socket]
  )

  // ── Listen for real incidents arriving via socket ───────────────────────
  useEffect(() => {
    if (!socket) return

    const handleRealIncident = (data) => {
      console.log('[Simulation] Real incident received via socket:', data)
      const coords = resolveIncidentLatLng(data)
      if (!coords) {
        console.warn('[Simulation] Could not resolve coordinates from socket incident:', data)
        return
      }

      const incidentId = data.id || data._id || `inc_${Date.now()}`
      const normalized = {
        id: incidentId,
        type: data.incidentType || data.type || 'Emergency',
        latitude: coords[0],
        longitude: coords[1],
        status: 'active',
        severity: data.severityLevel || data.severity || 'critical',
        reportedAt: data.createdAt || data.reportedAt || new Date().toISOString(),
        _raw: data,
      }

      console.log('🚨 Incident Coordinates:', normalized.latitude, normalized.longitude)

      // Add to map incidents
      setDemoIncidents((prev) => {
        if (prev.some((i) => i.id === incidentId)) return prev
        return [...prev, normalized]
      })

      // Auto-dispatch if not already simulating
      if (!simulating) {
        dispatchToIncident(normalized)
      }
    }

    // Backend emits "incident_created" via EVENTS.INCIDENT.CREATED
    socket.on('incident_created', handleRealIncident)
    // Also listen for the demo event name for backwards compatibility
    socket.on('incident:reported', handleRealIncident)

    return () => {
      socket.off('incident_created', handleRealIncident)
      socket.off('incident:reported', handleRealIncident)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, simulating, ambulances, dispatchToIncident])

  // ── "Simulate Incident" button handler ─────────────────────────────────
  // Fetches the latest ACTIVE incident from the real API and dispatches to it.
  // Falls back to map center ONLY if no real incidents exist in the database.
  const simulateIncident = useCallback(async () => {
    if (simulating) return

    try {
      // Try to fetch real active incidents from the API
      const response = await getIncidents({ status: 'reported' })
      const incidents = response?.incidents || response || []

      // Find the latest active/reported incident
      const active =
        incidents.find(
          (i) =>
            (i.status || '').toLowerCase() === 'reported' ||
            (i.status || '').toLowerCase() === 'active' ||
            (i.status || '').toLowerCase() === 'verified' ||
            (i.status || '').toLowerCase() === 'dispatched'
        ) || incidents[0]

      if (active) {
        const coords = resolveIncidentLatLng(active)
        if (coords) {
          const normalized = {
            id: active._id || active.id || `inc_${Date.now()}`,
            type: active.incidentType || active.type || 'Emergency',
            latitude: coords[0],
            longitude: coords[1],
            status: 'active',
            severity: active.severityLevel || active.severity || 'critical',
            reportedAt: active.createdAt || active.reportedAt || new Date().toISOString(),
            _raw: active,
          }

          console.log('🚨 Incident Coordinates:', normalized.latitude, normalized.longitude)
          console.log('🎯 Ambulance Target:', normalized.latitude, normalized.longitude)

          dispatchToIncident(normalized)
          return
        }
      }
    } catch (err) {
      console.warn('[Simulation] Could not fetch incidents from API:', err.message)
    }

    // ── Fallback: no real incidents found → use exact map center ─────────
    console.warn('[Simulation] No real incidents found — using exact map center as fallback')
    const [lat, lng] = mapCenter
    const fallback = {
      id: `fallback_inc_${Date.now()}`,
      type: 'Demo Emergency (no real incidents)',
      latitude: lat,
      longitude: lng,
      status: 'active',
      severity: 'critical',
      reportedAt: new Date().toISOString(),
    }
    console.log('🚨 Incident Coordinates:', fallback.latitude, fallback.longitude)
    console.log('🎯 Ambulance Target:', fallback.latitude, fallback.longitude)
    dispatchToIncident(fallback)
  }, [simulating, mapCenter, dispatchToIncident])

  // ── Dismiss a specific arrival banner ─────────────────────────────────────
  const dismissArrival = useCallback((incidentId) => {
    setArrivals((prev) => prev.filter((a) => a.incidentId !== incidentId))
  }, [])

  return {
    demoIncidents,
    ambulanceOverrides,
    routeLines,
    etaInfo,
    arrivals,
    simulating,
    simulateIncident,
    dispatchToIncident,
    dismissArrival,
  }
}
