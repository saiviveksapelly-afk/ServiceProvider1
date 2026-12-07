import path from 'node:path';
import Provider from '../models/Provider.js';
import { deletePrivateFile, readPrivateFile } from '../utils/privateStorage.js';
import { getMissingApplicationFields, serviceCategories } from '../utils/providerApplication.js';

export { serviceCategories };

const editableStatuses = ['draft', 'rejected', 'approved'];
const submittableStatuses = ['draft', 'rejected'];
const normalizedDocumentTypes = {
  identity: 'identity_verification',
  identity_verification: 'identity_verification',
  address: 'address_proof',
  address_proof: 'address_proof',
  other: 'other',
};

const providerFor = async (userId) => Provider.findOne({ user: userId });
const isEditable = (provider) => editableStatuses.includes(provider.applicationStatus);
const isSubmittable = (provider) => submittableStatuses.includes(provider.applicationStatus);

const assertEditable = (provider, res) => {
  if (isEditable(provider)) return true;
  res.status(409).json({ success: false, message: 'Profile changes are locked while your application is pending review.' });
  return false;
};

const responseDocument = (document) => ({
  id: document._id,
  documentType: document.documentType,
  fileName: document.fileName,
  uploadedAt: document.uploadedAt,
  accessUrl: `/api/providers/me/documents/${document._id}`,
});

export const providerData = (provider) => ({
  id: provider._id,
  phone: provider.phone,
  profilePhotoUrl: provider.profilePhoto ? '/api/providers/me/photo' : null,
  serviceCategories: provider.serviceCategories,
  skills: provider.skills,
  experience: provider.experience,
  bio: provider.bio,
  serviceLocation: provider.serviceLocation,
  documents: provider.documents.map(responseDocument),
  applicationStatus: provider.applicationStatus,
  rejectionRemarks: provider.rejectionRemarks,
  submittedAt: provider.submittedAt,
});

const findProviderOr404 = async (req, res) => {
  const provider = await providerFor(req.user._id);
  if (!provider) res.status(404).json({ success: false, message: 'Provider profile not found.' });
  return provider;
};

const removeUploadedFile = async (file, env) => {
  if (!file?.filename) return;
  try { await deletePrivateFile(file.filename, env); }
  catch (error) { console.error(`Provider upload cleanup failed for ${path.basename(file.filename)}: ${error.message}`); }
};

const removePrivateFile = async (storedName, env) => {
  try { await deletePrivateFile(storedName, env); }
  catch (error) { console.error(`Private provider file cleanup failed for ${path.basename(storedName)}: ${error.message}`); }
};

const parseArrayField = (value) => {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return value; }
};

export const getMe = async (req, res, next) => {
  try {
    const provider = await findProviderOr404(req, res);
    if (!provider) return;
    return res.json({ success: true, data: { provider: providerData(provider) } });
  } catch (error) { return next(error); }
};

export const updateMe = async (req, res, next) => {
  try {
    const provider = await findProviderOr404(req, res);
    if (!provider) { await removeUploadedFile(req.file, req.runtimeEnv); return; }
    if (!assertEditable(provider, res)) { await removeUploadedFile(req.file, req.runtimeEnv); return; }
    if (Object.hasOwn(req.body, 'applicationStatus')) {
      await removeUploadedFile(req.file, req.runtimeEnv);
      return res.status(400).json({ success: false, message: 'Application status cannot be changed through profile updates.' });
    }

    const { phone, experience, bio } = req.body;
    const categories = parseArrayField(req.body.serviceCategories);
    const skills = parseArrayField(req.body.skills);
    let serviceLocation = req.body.serviceLocation;
    if (typeof serviceLocation === 'string') {
      try { serviceLocation = JSON.parse(serviceLocation); } catch { /* validate below */ }
    }
    if (phone !== undefined) provider.phone = phone;
    if (categories !== undefined) {
      if (!Array.isArray(categories) || categories.some((item) => !serviceCategories.includes(item))) {
        await removeUploadedFile(req.file, req.runtimeEnv);
        return res.status(400).json({ success: false, message: 'Service categories must be selected from the predefined categories.' });
      }
      provider.serviceCategories = categories;
    }
    if (skills !== undefined) {
      if (!Array.isArray(skills) || skills.some((item) => typeof item !== 'string' || !item.trim())) {
        await removeUploadedFile(req.file, req.runtimeEnv);
        return res.status(400).json({ success: false, message: 'Skills must be a list of non-empty strings.' });
      }
      provider.skills = skills.map((item) => item.trim());
    }
    if (experience !== undefined) provider.experience = experience === '' ? undefined : experience;
    if (bio !== undefined) provider.bio = bio;
    if (serviceLocation !== undefined) {
      if (!serviceLocation || typeof serviceLocation !== 'object' || Array.isArray(serviceLocation)) {
        await removeUploadedFile(req.file, req.runtimeEnv);
        return res.status(400).json({ success: false, message: 'Service location must be an object.' });
      }
      provider.serviceLocation = serviceLocation;
    }
    const previousPhoto = provider.profilePhoto;
    if (req.file) provider.profilePhoto = path.basename(req.file.filename);
    await provider.save();
    if (req.file && previousPhoto) {
      await removePrivateFile(previousPhoto, req.runtimeEnv);
    }
    return res.json({ success: true, message: 'Provider profile updated.', data: { provider: providerData(provider) } });
  } catch (error) { await removeUploadedFile(req.file, req.runtimeEnv); return next(error); }
};

export const addDocument = async (req, res, next) => {
  try {
    const provider = await findProviderOr404(req, res);
    if (!provider) { await removeUploadedFile(req.file, req.runtimeEnv); return; }
    if (!assertEditable(provider, res)) { await removeUploadedFile(req.file, req.runtimeEnv); return; }
    if (!req.file) return res.status(400).json({ success: false, message: 'A file is required.' });
    const type = normalizedDocumentTypes[req.body.documentType];
    if (!type) {
      await removeUploadedFile(req.file, req.runtimeEnv);
      return res.status(400).json({ success: false, message: 'Document type must be identity_verification, address_proof, or other.' });
    }
    provider.documents.push({ documentType: type, fileName: path.basename(req.file.originalname).slice(0, 255), filePath: path.basename(req.file.filename) });
    await provider.save();
    const document = provider.documents.at(-1);
    return res.status(201).json({ success: true, message: 'Document uploaded.', data: { document: responseDocument(document) } });
  } catch (error) { await removeUploadedFile(req.file, req.runtimeEnv); return next(error); }
};

export const deleteDocument = async (req, res, next) => {
  try {
    const provider = await findProviderOr404(req, res);
    if (!provider) return;
    if (!assertEditable(provider, res)) return;
    const document = provider.documents.id(req.params.documentId);
    if (!document) return res.status(404).json({ success: false, message: 'Document not found.' });
    provider.documents.pull(document._id);
    await provider.save();
    await removePrivateFile(document.filePath, req.runtimeEnv);
    return res.json({ success: true, message: 'Document deleted.' });
  } catch (error) { return next(error); }
};

export const submitApplication = async (req, res, next) => {
  try {
    const provider = await findProviderOr404(req, res);
    if (!provider) return;
    if (!isSubmittable(provider)) return res.status(409).json({ success: false, message: 'This application cannot be submitted in its current status.' });
    const missing = getMissingApplicationFields(provider);
    if (missing.length) return res.status(400).json({ success: false, message: 'Complete all required onboarding information before submitting.', errors: missing });

    provider.applicationStatus = 'pending';
    provider.submittedAt = new Date();
    provider.rejectionRemarks = undefined;
    await provider.save();
    return res.json({ success: true, message: 'Application submitted for review.', data: { provider: providerData(provider) } });
  } catch (error) { return next(error); }
};

export const getStatus = async (req, res, next) => {
  try {
    const provider = await findProviderOr404(req, res);
    if (!provider) return;
    return res.json({ success: true, data: { applicationStatus: provider.applicationStatus, rejectionRemarks: provider.rejectionRemarks, submittedAt: provider.submittedAt } });
  } catch (error) { return next(error); }
};

const sendPrivateFile = async (storedName, req, res, next) => {
  try {
    const file = await readPrivateFile(storedName, req.runtimeEnv);
    if (!file) return res.status(404).json({ success: false, message: 'File not found.' });
    return res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Type': file.contentType || 'application/octet-stream' }).send(file.body);
  } catch (error) {
    return next(error);
  }
};

export const getDocument = async (req, res, next) => {
  try {
    const provider = await findProviderOr404(req, res);
    if (!provider) return;
    const document = provider.documents.id(req.params.documentId);
    if (!document) return res.status(404).json({ success: false, message: 'Document not found.' });
    return sendPrivateFile(document.filePath, req, res, next);
  } catch (error) { return next(error); }
};

export const getPhoto = async (req, res, next) => {
  try {
    const provider = await findProviderOr404(req, res);
    if (!provider) return;
    if (!provider.profilePhoto) return res.status(404).json({ success: false, message: 'Profile photo not found.' });
    return sendPrivateFile(provider.profilePhoto, req, res, next);
  } catch (error) { return next(error); }
};
