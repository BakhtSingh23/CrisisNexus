import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, Marker, Popup, Polyline, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'

const DEFAULT_CENTER = [0, 0]
const DEFAULT_ZOOM = 13

const SEVERITY_COLORS = {
  critical: '#ef4444',
  high: '#f97316',
  medium: '#f59e0b',
  low: '#22c55e'
}

const HOSPITAL_STATUS_COLORS = {
  ready: '#10b981',
  limited: '#f59e0b',
  overloaded: '#ef4444',
  closed: '#6b7280'
}

const AMBULANCE_STATUS_COLORS = {
  responding: '#2563eb',
  'in-transit': '#2563eb',
  assigned: '#2563eb',
  'on-scene': '#0ea5e9',
  idle: '#64748b',
  default: '#0ea5e9'
}

const TYPE_DEFAULTS = {
  incident: { label: 'I', color: '#e11d48' },
  ambulance: { label: 'A', color: '#0ea5e9' },
  hospital: { label: 'H', color: '#10b981' },
  user: { label: 'U', color: '#6366f1' },
  default: { label: 'M', color: '#4338ca' }
}

const createIcon = ({ type = 'default', color, label }) => {
  const fallback = TYPE_DEFAULTS[type] || TYPE_DEFAULTS.default
  const bg = color || fallback.color

  return L.divIcon({
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -12],
    html: `
      <span style="
        display: flex;
        align-items: center;
        justify-content: center;
        width: 28px;
        height: 28px;
        border-radius: 14px;
        background: ${bg};
        color: #fff;
        border: 2px solid #fff;
        box-shadow: 0 4px 10px rgba(0,0,0,0.25);
        font-size: 12px;
        font-weight: 700;
      ">
        ${label || fallback.label}
      </span>
    `
  })
}

/**
 * Create a pulsing incident icon for demo incidents.
 * @param {'active'|'resolved'} status
 */
const createPulsingIncidentIcon = (status = 'active') => {
  const bg = status === 'resolved' ? '#22c55e' : '#ef4444'
  const pulseClass = status === 'active' ? 'demo-pulse' : ''

  return L.divIcon({
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -16],
    html: `
      <span class="${pulseClass}" style="
        display: flex;
        align-items: center;
        justify-content: center;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: ${bg};
        color: #fff;
        border: 3px solid #fff;
        box-shadow: 0 0 16px ${bg}88;
        font-size: 16px;
        font-weight: 900;
        position: relative;
      ">
        ⚠
      </span>
    `
  })
}

const normalizeLatLng = (point, fallback = DEFAULT_CENTER) => {
  if (!point) return fallback
  if (Array.isArray(point) && point.length === 2) return point

  const lat = point.lat ?? point.latitude
  const lng = point.lng ?? point.longitude

  if (typeof lat === 'number' && typeof lng === 'number') {
    return [lat, lng]
  }

  return fallback
}

const withType = (items = [], fallbackType, fallbackPosition) =>
  items
    .map(item => ({
      ...item,
      type: item.type || fallbackType,
      position: normalizeLatLng(item.position || item.coords, fallbackPosition)
    }))
    .filter(item => Array.isArray(item.position))

function ChangeView({ center, zoom }) {
  const map = useMap()

  useEffect(() => {
    map.setView(center, zoom)
  }, [center, zoom, map])

  return null
}

function LiveMarker({ marker }) {
  const markerRef = useRef(null)
  const { position } = marker

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.setLatLng(position)
    }
  }, [position])

  const handleClick = () => {
    if (markerRef.current) {
      markerRef.current.openPopup()
    }
    if (marker.onClick) {
      marker.onClick(marker)
    }
  }

  return (
    <Marker
      ref={markerRef}
      position={position}
      icon={createIcon({ type: marker.type, color: marker.color, label: marker.label })}
      eventHandlers={{ click: handleClick }}
    >
      {marker.popup && <Popup>{marker.popup}</Popup>}
    </Marker>
  )
}

/**
 * Demo incident marker with pulsing icon.
 * Renders a red pulsing marker for active and green for resolved.
 */
function DemoIncidentMarker({ incident }) {
  const pos = [incident.latitude, incident.longitude]
  const icon = createPulsingIncidentIcon(incident.status)

  return (
    <Marker position={pos} icon={icon}>
      <Popup>
        <div style={{ minWidth: 180 }}>
          <strong style={{ color: incident.status === 'resolved' ? '#22c55e' : '#ef4444' }}>
            {incident.status === 'resolved' ? '✅ Resolved' : '🚨 Emergency'}
          </strong>
          <div>Type: {incident.type}</div>
          <div>Lat: {incident.latitude.toFixed(4)}</div>
          <div>Lng: {incident.longitude.toFixed(4)}</div>
          <div>Status: {incident.status.toUpperCase()}</div>
        </div>
      </Popup>
    </Marker>
  )
}

function MapView({
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  incidents = [],
  ambulances = [],
  hospitals = [],
  markers = [],
  userMarkerLabel = 'You',
  enableUserLocation = false,
  autoCenterOnUser = false,
  height = '400px',
  tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  tileAttribution = '&copy; OpenStreetMap contributors',
  showZoomControl = true,
  scrollWheelZoom = true,
  onIncidentClick,
  onAmbulanceClick,
  onHospitalClick,
  // Demo simulation props (optional)
  demoIncidents = [],
  demoRouteLines = [],
  demoEtaInfo = {},
  demoArrivals = [],
}) {
  const [userLocation, setUserLocation] = useState(null)

  useEffect(() => {
    if (!enableUserLocation || !navigator?.geolocation) return

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude])
      },
      (err) => console.warn('Geolocation error', err),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
    )

    return () => navigator.geolocation.clearWatch(watchId)
  }, [enableUserLocation])

  const resolvedCenter = normalizeLatLng(
    autoCenterOnUser && userLocation ? userLocation : center,
    DEFAULT_CENTER
  )

  const allMarkers = useMemo(() => {
    const unique = new Map()

    const addMarker = (item) => {
      if (!item || !Array.isArray(item.position)) return
      const key = item.id || `${item.type}-${item.position.join(',')}-${item.label || ''}`
      if (unique.has(key)) return
      unique.set(key, item)
    }

    withType(incidents, 'incident', resolvedCenter).forEach(inc => {
      const severityColor = SEVERITY_COLORS[inc.severity] || SEVERITY_COLORS[inc.severityLevel]
      addMarker({
        ...inc,
        color: severityColor || TYPE_DEFAULTS.incident.color,
        label: (inc.severity || inc.severityLevel || 'I').toString().charAt(0).toUpperCase(),
        popup: inc.popup || inc.label,
        onClick: onIncidentClick
      })
    })

    withType(ambulances, 'ambulance', resolvedCenter).forEach(amb => {
      const status = amb.status || amb.state || 'default'
      const isAssigned = Boolean(amb.assignedIncidentId)
      const color = isAssigned ? '#1d4ed8' : AMBULANCE_STATUS_COLORS[status] || AMBULANCE_STATUS_COLORS.default

      addMarker({
        ...amb,
        color,
        label: amb.label || 'A',
        popup: amb.popup || amb.name || amb.vehicleIdentifier,
        onClick: onAmbulanceClick
      })
    })

    withType(hospitals, 'hospital', resolvedCenter).forEach(hosp => {
      const readiness = hosp.readiness || hosp.status
      const color = HOSPITAL_STATUS_COLORS[readiness] || TYPE_DEFAULTS.hospital.color

      addMarker({
        ...hosp,
        color,
        label: hosp.label || 'H',
        popup: hosp.popup || hosp.name,
        onClick: onHospitalClick
      })
    })

    withType(markers, 'default', resolvedCenter).forEach(addMarker)

    if (userLocation) {
      addMarker({
        id: 'user',
        type: 'user',
        position: userLocation,
        label: 'U',
        popup: userMarkerLabel,
        color: TYPE_DEFAULTS.user.color
      })
    }

    return Array.from(unique.values())
  }, [incidents, ambulances, hospitals, markers, userLocation, resolvedCenter, onIncidentClick, onAmbulanceClick, onHospitalClick, userMarkerLabel])

  return (
    <MapContainer
      center={resolvedCenter}
      zoom={zoom}
      scrollWheelZoom={scrollWheelZoom}
      zoomControl={showZoomControl}
      style={{ height, width: '100%' }}
    >
      <ChangeView center={resolvedCenter} zoom={zoom} />

      <TileLayer attribution={tileAttribution} url={tileUrl} />

      {allMarkers.map(marker => (
        <LiveMarker
          key={marker.id || `${marker.type}-${marker.position.join(',')}-${marker.label || ''}`}
          marker={marker}
        />
      ))}

      {/* Demo incident markers */}
      {demoIncidents.map(inc => (
        <DemoIncidentMarker key={inc.id} incident={inc} />
      ))}

      {/* Demo route polylines */}
      {demoRouteLines.map(route => (
        <Polyline
          key={`route-${route.ambulanceId}-${route.incidentId}`}
          positions={route.points}
          pathOptions={{ color: '#3b82f6', weight: 4, dashArray: '10 6', opacity: 0.8 }}
        />
      ))}
    </MapContainer>
  )
}

export default MapView
