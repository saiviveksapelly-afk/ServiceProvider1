import bcrypt from 'bcryptjs';
import path from 'node:path';
import Provider from '../models/Provider.js';
import User from '../models/User.js';
import { getMissingApplicationFields, serviceCategories } from '../utils/providerApplication.js';
import { deletePrivateFile } from '../utils/privateStorage.js';
import {
  createAuthToken,
  getAuthCookie,
  getAuthCookieClearOptions,
} from '../utils/auth.js';

const removeRegistrationFiles = async (files = [], env) => {
  await Promise.all(files.map((file) => deletePrivateFile(file?.filename, env).catch((error) => {
    console.error(`Registration upload cleanup failed for ${path.basename(file?.filename || 'upload')}: ${error.message}`);
  })));
};

const parseJsonField = (value) => {
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); } catch { return null; }
};

const register = async (req, res, next) => {
  let user;
  const uploadedFiles = Object.values(req.files || {}).flat();

  try {
    const { name, email, password, phone, experience, bio } = req.body;
    const categories = parseJsonField(req.body.serviceCategories);
    const skills = parseJsonField(req.body.skills);
    const serviceLocation = parseJsonField(req.body.serviceLocation);
    const photo = req.files?.profilePhoto?.[0];
    const identityDocument = req.files?.identityDocument?.[0];
    const addressProof = req.files?.addressProof?.[0];
    const additionalDocuments = req.files?.additionalDocuments || [];
    const documents = [
      identityDocument && { documentType: 'identity_verification', fileName: path.basename(identityDocument.originalname).slice(0, 255), filePath: identityDocument.filename },
      addressProof && { documentType: 'address_proof', fileName: path.basename(addressProof.originalname).slice(0, 255), filePath: addressProof.filename },
      ...additionalDocuments.map((file) => ({ documentType: 'other', fileName: path.basename(file.originalname).slice(0, 255), filePath: file.filename })),
    ].filter(Boolean);

    const fieldErrors = [];
    if (phone && (typeof phone !== 'string' || phone.trim().length > 30)) fieldErrors.push('phone');
    if (!Array.isArray(categories) || !categories.length || categories.some((item) => !serviceCategories.includes(item))) fieldErrors.push('serviceCategories');
    if (skills !== undefined && (!Array.isArray(skills) || skills.some((item) => typeof item !== 'string' || !item.trim()))) fieldErrors.push('skills');
    if (experience !== undefined && experience !== '' && (!Number.isFinite(Number(experience)) || Number(experience) < 0)) fieldErrors.push('experience');
    if (bio !== undefined && (typeof bio !== 'string' || bio.length > 2000)) fieldErrors.push('bio');
    if (serviceLocation !== undefined && (!serviceLocation || typeof serviceLocation !== 'object' || Array.isArray(serviceLocation))) fieldErrors.push('serviceLocation');
    if (!photo) fieldErrors.push('profilePhoto');
    if (!identityDocument) fieldErrors.push('identityDocument');
    if (!addressProof) fieldErrors.push('addressProof');

    const application = {
      phone: typeof phone === 'string' ? phone : '',
      profilePhoto: photo?.filename,
      serviceCategories: Array.isArray(categories) ? categories : [],
      skills: Array.isArray(skills) ? skills.filter((item) => typeof item === 'string') : [],
      experience: experience === undefined || experience === '' ? undefined : Number(experience),
      bio: typeof bio === 'string' ? bio : '',
      serviceLocation: serviceLocation && typeof serviceLocation === 'object' ? serviceLocation : {},
      documents,
    };
    fieldErrors.push(...getMissingApplicationFields(application));
    if (fieldErrors.length) {
      await removeRegistrationFiles(uploadedFiles, req.runtimeEnv);
      return res.status(400).json({
        success: false,
        message: 'Complete all required onboarding information and documents before submitting.',
        errors: [...new Set(fieldErrors)],
      });
    }

    user = await User.create({ name, email, password, role: 'provider' });
    await Provider.create({
      user: user._id,
      phone: typeof phone === 'string' ? phone.trim() : '',
      profilePhoto: photo.filename,
      serviceCategories: categories,
      skills: Array.isArray(skills) ? skills.map((item) => item.trim()) : [],
      experience: experience === undefined || experience === '' ? undefined : Number(experience),
      bio: typeof bio === 'string' ? bio.trim() : '',
      serviceLocation: serviceLocation && typeof serviceLocation === 'object' ? serviceLocation : {},
      documents,
      applicationStatus: 'pending',
      submittedAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: 'Your application has been submitted for review. You can sign in after an administrator approves it.',
      data: { applicationStatus: 'pending', email },
    });
  } catch (error) {
    if (user?._id) {
      try {
        await Provider.deleteOne({ user: user._id });
        await User.deleteOne({ _id: user._id });
      } catch (cleanupError) {
        console.error(`Registration rollback failed: ${cleanupError.message}`);
        // Preserve the original registration failure for the request response.
      }
    }

    await removeRegistrationFiles(uploadedFiles, req.runtimeEnv);

    if (error.code === 11000 && error.keyPattern?.email) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    return next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (user.role === 'provider') {
      const provider = await Provider.findOne({ user: user._id }).select('applicationStatus');
      if (!provider || provider.applicationStatus === 'pending') {
        return res.status(403).json({
          success: false,
          message: 'Your application is awaiting administrator review. We will notify you when a decision is made.',
        });
      }
    }

    const { name, value, options } = getAuthCookie(createAuthToken(user._id));
    res.cookie(name, value, options);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
};

const logout = (_req, res) => {
  res.clearCookie('token', getAuthCookieClearOptions());
  return res.status(200).json({ success: true, message: 'Logout successful.' });
};

const me = (req, res) =>
  res.status(200).json({ success: true, data: { user: req.user } });

export { register, login, logout, me };
