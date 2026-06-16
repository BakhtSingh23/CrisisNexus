/**
 * CENTRALIZED API SERVICES EXPORT
 * 
 * This index file exports all API services and the core API client
 * 
 * Import examples:
 *   import { reportIncident } from '@/services/incidentApiService'
 *   import { getHospitals } from '@/services/hospitalApiService'
 *   import { getAmbulances } from '@/services/ambulanceApiService'
 *   import { createDispatch } from '@/services/dispatchApiService'
 *   import { login } from '@/services/authApiService'
 *   import { apiGet, apiPost } from '@/services/apiClient'
 */

// Core API client
export * from './apiClient'

// Domain-specific services
export * as incidentApiService from './incidentApiService'
export * as hospitalApiService from './hospitalApiService'
export * as ambulanceApiService from './ambulanceApiService'
export * as dispatchApiService from './dispatchApiService'
export * as authApiService from './authApiService'

// Legacy imports for backward compatibility
import api from './api'
import incidentService from './incidentService'
import authService from './authService'
import authorityService from './authorityService'

export { incidentService, authService, authorityService }
export { api }
