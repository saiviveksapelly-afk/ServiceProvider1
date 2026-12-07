import axios from 'axios';

const configuredBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').trim().replace(/\/+$/, '');
const baseURL = /\/api$/i.test(configuredBaseUrl) ? configuredBaseUrl : `${configuredBaseUrl}/api`;

const api = axios.create({ baseURL, withCredentials: true });
export default api;
