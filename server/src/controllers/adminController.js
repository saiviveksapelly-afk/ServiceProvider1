import mongoose from 'mongoose';
import Provider from '../models/Provider.js';
import User from '../models/User.js';
import { readPrivateFile } from '../utils/privateStorage.js';
import { serviceCategories } from './providerController.js';

const statuses = ['draft', 'pending', 'approved', 'rejected'];
const queryKeys = new Set(['page', 'limit', 'search', 'name', 'email', 'status', 'category', 'sort']);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const isObjectId = (value) => mongoose.isObjectIdOrHexString(value);

const documentData = (providerId, document) => ({
  id: document._id,
  documentType: document.documentType,
  fileName: document.fileName,
  uploadedAt: document.uploadedAt,
  accessUrl: `/api/admin/providers/${providerId}/documents/${document._id}`,
});

const adminProviderData = (provider) => {
  const user = provider.user;
  const providerId = provider._id;
  return {
    id: providerId,
    name: user?.name,
    email: user?.email,
    phone: provider.phone,
    profilePhotoUrl: provider.profilePhoto ? `/api/admin/providers/${providerId}/photo` : null,
    serviceCategories: provider.serviceCategories,
    skills: provider.skills,
    experience: provider.experience,
    bio: provider.bio,
    serviceLocation: provider.serviceLocation,
    documents: provider.documents.map((document) => documentData(providerId, document)),
    applicationStatus: provider.applicationStatus,
    rejectionRemarks: provider.rejectionRemarks,
    submittedAt: provider.submittedAt,
    reviewedAt: provider.reviewedAt,
    reviewedBy: provider.reviewedBy,
    createdAt: provider.createdAt,
    updatedAt: provider.updatedAt,
  };
};

const validateProviderId = (value, res) => {
  if (isObjectId(value)) return true;
  res.status(400).json({ success: false, message: 'Provider ID must be a valid MongoDB ID.' });
  return false;
};

const validateAdminListQuery = (query, res) => {
  const unknownKeys = Object.keys(query).filter((key) => !queryKeys.has(key));
  if (unknownKeys.length) {
    res.status(400).json({ success: false, message: `Unsupported query parameter: ${unknownKeys[0]}.` });
    return null;
  }

  const page = query.page === undefined ? 1 : Number(query.page);
  const limit = query.limit === undefined ? 20 : Number(query.limit);
  if (!Number.isInteger(page) || page < 1) {
    res.status(400).json({ success: false, message: 'page must be a positive integer.' });
    return null;
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    res.status(400).json({ success: false, message: 'limit must be an integer between 1 and 100.' });
    return null;
  }
  for (const field of ['search', 'name', 'email']) {
    if (query[field] !== undefined && (typeof query[field] !== 'string' || query[field].trim().length > 100)) {
      res.status(400).json({ success: false, message: `${field} must be a string of at most 100 characters.` });
      return null;
    }
  }
  if (query.status !== undefined && !statuses.includes(query.status)) {
    res.status(400).json({ success: false, message: `status must be one of: ${statuses.join(', ')}.` });
    return null;
  }
  if (query.category !== undefined && !serviceCategories.includes(query.category)) {
    res.status(400).json({ success: false, message: 'category must be one of the predefined service categories.' });
    return null;
  }
  if (query.sort !== undefined && !['asc', 'desc'].includes(query.sort)) {
    res.status(400).json({ success: false, message: 'sort must be either asc or desc.' });
    return null;
  }

  return { page, limit, sortDirection: query.sort === 'asc' ? 1 : -1 };
};

export const getDashboard = async (_req, res, next) => {
  try {
    const [totalProviders, pendingApplications, approvedApplications, rejectedApplications] = await Promise.all([
      Provider.countDocuments(),
      Provider.countDocuments({ applicationStatus: 'pending' }),
      Provider.countDocuments({ applicationStatus: 'approved' }),
      Provider.countDocuments({ applicationStatus: 'rejected' }),
    ]);
    return res.json({
      success: true,
      data: { totalProviders, pendingApplications, approvedApplications, rejectedApplications },
    });
  } catch (error) { return next(error); }
};

export const listProviders = async (req, res, next) => {
  try {
    const pagination = validateAdminListQuery(req.query, res);
    if (!pagination) return;

    const providerFilter = {};
    if (req.query.status) providerFilter.applicationStatus = req.query.status;
    if (req.query.category) providerFilter.serviceCategories = req.query.category;

    const userFilter = { role: 'provider' };
    if (req.query.search || req.query.name || req.query.email) {
      const clauses = [];
      if (req.query.search) {
        const search = new RegExp(escapeRegex(req.query.search.trim()), 'i');
        clauses.push({ $or: [{ name: search }, { email: search }] });
      }
      if (req.query.name) clauses.push({ name: new RegExp(escapeRegex(req.query.name.trim()), 'i') });
      if (req.query.email) clauses.push({ email: new RegExp(escapeRegex(req.query.email.trim()), 'i') });
      userFilter.$and = clauses;
    }
    const hasUserSearch = req.query.search || req.query.name || req.query.email;
    const matchingUsers = hasUserSearch ? await User.find(userFilter).select('_id').lean() : [];
    if (req.query.search) {
      const search = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      providerFilter.$or = [
        { serviceCategories: search },
        { skills: search },
        { user: { $in: matchingUsers.map(({ _id }) => _id) } },
      ];
    } else if (req.query.name || req.query.email) {
      providerFilter.user = { $in: matchingUsers.map(({ _id }) => _id) };
    }

    const skip = (pagination.page - 1) * pagination.limit;
    const sort = { submittedAt: pagination.sortDirection, _id: pagination.sortDirection };
    const [providers, total] = await Promise.all([
      Provider.find(providerFilter)
        .populate({ path: 'user', select: 'name email', match: { role: 'provider' } })
        .sort(sort).skip(skip).limit(pagination.limit),
      Provider.countDocuments(providerFilter),
    ]);
    const visibleProviders = providers.filter((provider) => provider.user);
    return res.json({
      success: true,
      data: {
        providers: visibleProviders.map((provider) => ({
          id: provider._id,
          name: provider.user.name,
          email: provider.user.email,
          phone: provider.phone,
          serviceCategories: provider.serviceCategories,
          applicationStatus: provider.applicationStatus,
          submittedAt: provider.submittedAt,
        })),
        pagination: { page: pagination.page, limit: pagination.limit, total, pages: Math.ceil(total / pagination.limit) },
      },
    });
  } catch (error) { return next(error); }
};

export const getProvider = async (req, res, next) => {
  try {
    if (!validateProviderId(req.params.id, res)) return;
    const provider = await Provider.findById(req.params.id)
      .populate({ path: 'user', select: 'name email role' });
    if (!provider || provider.user?.role !== 'provider') {
      return res.status(404).json({ success: false, message: 'Provider not found.' });
    }
    return res.json({ success: true, data: { provider: adminProviderData(provider) } });
  } catch (error) { return next(error); }
};

export const getProviderDocument = async (req, res, next) => {
  try {
    if (!validateProviderId(req.params.id, res)) return;
    if (!isObjectId(req.params.documentId)) {
      return res.status(400).json({ success: false, message: 'Document ID must be a valid MongoDB ID.' });
    }
    const provider = await Provider.findById(req.params.id).select('user documents');
    if (!provider) return res.status(404).json({ success: false, message: 'Provider not found.' });
    const user = await User.findById(provider.user).select('role');
    if (user?.role !== 'provider') return res.status(404).json({ success: false, message: 'Provider not found.' });
    const document = provider.documents.id(req.params.documentId);
    if (!document) return res.status(404).json({ success: false, message: 'Document not found.' });

    const file = await readPrivateFile(document.filePath, req.runtimeEnv);
    if (!file) return res.status(404).json({ success: false, message: 'File not found.' });
    const originalName = (document.fileName || `${document.documentType}-${document._id}`).split(/[\\/]/).pop().replace(/[\r\n]/g, '_');
    res.attachment(originalName);
    return res.set({
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Type': file.contentType || 'application/octet-stream',
    }).send(file.body);
  } catch (error) { return next(error); }
};

export const getProviderPhoto = async (req, res, next) => {
  try {
    if (!validateProviderId(req.params.id, res)) return;
    const provider = await Provider.findById(req.params.id).select('user profilePhoto');
    if (!provider) return res.status(404).json({ success: false, message: 'Provider not found.' });
    const user = await User.findById(provider.user).select('role');
    if (user?.role !== 'provider') return res.status(404).json({ success: false, message: 'Provider not found.' });
    const file = await readPrivateFile(provider.profilePhoto, req.runtimeEnv);
    if (!file) return res.status(404).json({ success: false, message: 'Profile photo not found.' });
    return res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Type': file.contentType || 'application/octet-stream' }).send(file.body);
  } catch (error) { return next(error); }
};

const changePendingStatus = async (providerId, update) => Provider.findOneAndUpdate(
  { _id: providerId, applicationStatus: 'pending' },
  update,
  { new: true, runValidators: true },
).populate({ path: 'user', select: 'name email role' });

const getPendingProviderOrConflict = async (providerId, res) => {
  const provider = await Provider.findById(providerId).select('_id applicationStatus');
  if (!provider) {
    res.status(404).json({ success: false, message: 'Provider not found.' });
    return null;
  }
  if (provider.applicationStatus !== 'pending') {
    res.status(409).json({ success: false, message: 'Only pending applications can be reviewed.' });
    return null;
  }
  return true;
};

export const approveProvider = async (req, res, next) => {
  try {
    if (!validateProviderId(req.params.id, res)) return;
    const exists = await getPendingProviderOrConflict(req.params.id, res);
    if (!exists) return;
    const provider = await changePendingStatus(req.params.id, {
      $set: { applicationStatus: 'approved', reviewedAt: new Date(), reviewedBy: req.user._id },
      $unset: { rejectionRemarks: 1 },
    });
    if (!provider) return res.status(409).json({ success: false, message: 'Application status changed while it was being reviewed. Reload and try again.' });
    if (provider.user?.role !== 'provider') return res.status(404).json({ success: false, message: 'Provider not found.' });
    return res.json({ success: true, message: 'Provider application approved.', data: { provider: adminProviderData(provider) } });
  } catch (error) { return next(error); }
};

export const rejectProvider = async (req, res, next) => {
  try {
    if (!validateProviderId(req.params.id, res)) return;
    const remarks = req.body?.rejectionRemarks;
    if (typeof remarks !== 'string' || !remarks.trim()) {
      return res.status(400).json({ success: false, message: 'Rejection remarks are required.' });
    }
    if (remarks.trim().length > 2000) {
      return res.status(400).json({ success: false, message: 'Rejection remarks cannot exceed 2000 characters.' });
    }
    const exists = await getPendingProviderOrConflict(req.params.id, res);
    if (!exists) return;
    const provider = await changePendingStatus(req.params.id, {
      $set: { applicationStatus: 'rejected', rejectionRemarks: remarks.trim(), reviewedAt: new Date(), reviewedBy: req.user._id },
    });
    if (!provider) return res.status(409).json({ success: false, message: 'Application status changed while it was being reviewed. Reload and try again.' });
    if (provider.user?.role !== 'provider') return res.status(404).json({ success: false, message: 'Provider not found.' });
    return res.json({ success: true, message: 'Provider application rejected.', data: { provider: adminProviderData(provider) } });
  } catch (error) { return next(error); }
};
