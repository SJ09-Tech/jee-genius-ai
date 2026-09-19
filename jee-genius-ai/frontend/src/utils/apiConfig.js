export const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://jee-genius-ai-backend.onrender.com'

export const getAuthToken = () => (typeof window !== 'undefined' ? localStorage.getItem('sjtech_token') || '' : '')

export const getAuthHeaders = (customHeaders = {}) => {
  const token = getAuthToken()
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...customHeaders
  }
}

export default API_BASE_URL
