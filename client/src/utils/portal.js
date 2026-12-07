import { emptyProvider } from '../constants/provider.js';

export function errorMessage(error) {
 const body = error?.response?.data;
 if (Array.isArray(body?.errors) && body.errors.length) {
  const first = body.errors[0];
  if (first?.message) return first.message;
  const labels = { phone: 'Phone number', profilePhoto: 'Profile photo', serviceCategories: 'Service category', skills: 'At least two skills', experience: 'Years of experience', bio: 'Professional bio', 'serviceLocation.address': 'Street address', 'serviceLocation.city': 'City', 'serviceLocation.state': 'State or region', 'serviceLocation.pincode': 'Postal code', 'identity_verification document': 'Identity verification document', 'address_proof document': 'Address proof document' };
  return `Complete the required field: ${labels[first] || first}.`;
 }
 return body?.message || error?.message || 'Something went wrong. Please try again.';
}
export function initials(name = '') { return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'P'; }
export function pageTitle(path) { if (path.startsWith('/profile')) return path.endsWith('edit') ? 'Edit profile' : 'Complete profile'; if (path === '/application-status') return 'Application status'; return 'Overview'; }
export function getCompletion(provider = emptyProvider) {
 const location = provider.serviceLocation || {};
 const checks = [Boolean(provider.phone), Boolean(provider.profilePhotoUrl), provider.serviceCategories?.length > 0, (provider.skills?.length || 0) >= 2, provider.experience !== '' && provider.experience !== null && provider.experience !== undefined, Boolean(provider.bio?.trim()), ...['address', 'city', 'state', 'pincode'].map((field) => Boolean(location[field]?.trim())), provider.documents?.some((doc) => doc.documentType === 'identity_verification'), provider.documents?.some((doc) => doc.documentType === 'address_proof')];
 return Math.round(checks.filter(Boolean).length / checks.length * 100);
}
export function greeting() { const hour = new Date().getHours(); return hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'; }
export function formatDate(value) { return value ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value)) : '?'; }
export function statusLabel(status) { return ({ draft: 'Draft', pending: 'Pending', approved: 'Approved', rejected: 'Rejected' })[status] || status; }
export function documentTypeLabel(type) { return ({ identity_verification: 'Identity verification', address_proof: 'Address proof', other: 'Additional document' })[type] || 'Verification document'; }
