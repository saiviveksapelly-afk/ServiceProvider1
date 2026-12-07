export const serviceCategories = [
  'Plumbing', 'Electrical', 'Cleaning', 'Painting', 'Carpentry', 'Appliance Repair',
  'Beauty and Wellness', 'Home Maintenance', 'Pest Control', 'Other',
];

export const getMissingApplicationFields = (provider) => {
  const missing = [];
  if (!provider.profilePhoto) missing.push('profilePhoto');
  if (!provider.serviceCategories?.length) missing.push('serviceCategories');
  const types = new Set((provider.documents || []).map((document) => document.documentType));
  if (!types.has('identity_verification')) missing.push('identity_verification document');
  if (!types.has('address_proof')) missing.push('address_proof document');
  return missing;
};
