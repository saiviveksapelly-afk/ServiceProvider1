import crypto from 'node:crypto';
import path from 'node:path';
import multer from 'multer';
import { deletePrivateFile, storePrivateFile } from '../utils/privateStorage.js';

const allowedTypes = {
  'image/jpeg': { filenameExtension: '.jpg', extensions: ['.jpg', '.jpeg'] },
  'image/png': { filenameExtension: '.png', extensions: ['.png'] },
  'image/webp': { filenameExtension: '.webp', extensions: ['.webp'] },
  'application/pdf': { filenameExtension: '.pdf', extensions: ['.pdf'] },
};

const registrationFields = {
  profilePhoto: { maxCount: 1, imagesOnly: true, extensions: ['.jpg', '.jpeg', '.png', '.webp'] },
  identityDocument: { maxCount: 1, extensions: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'] },
  addressProof: { maxCount: 1, extensions: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'] },
  additionalDocuments: { maxCount: 5, extensions: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'] },
};

const storage = multer.memoryStorage();
const fileFilter = (fieldConfig) => (_req, file, callback) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const type = allowedTypes[file.mimetype];
  if (!fieldConfig.extensions.includes(ext) || !type || (fieldConfig.imagesOnly && !file.mimetype.startsWith('image/'))) {
    const error = new Error('Use JPG, PNG, WEBP, or PDF files with a matching extension. Profile photos must be images.');
    error.statusCode = 400;
    return callback(error);
  }
  return callback(null, true);
};

const persistParsedUploads = (upload) => (req, res, next) => upload(req, res, async (error) => {
  if (error) return next(error);
  const files = [...(req.file ? [req.file] : []), ...Object.values(req.files || {}).flat()];
  const stored = [];
  try {
    for (const file of files) {
      const type = allowedTypes[file.mimetype];
      file.filename = `${crypto.randomUUID()}${type.filenameExtension}`;
      await storePrivateFile(file, req.runtimeEnv);
      stored.push(file);
    }
    return next();
  } catch (storageError) {
    await Promise.all(stored.map((file) => deletePrivateFile(file.filename, req.runtimeEnv).catch(() => {})));
    return next(storageError);
  }
});

export const uploadProviderRegistration = persistParsedUploads(multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 8 },
  fileFilter: (_req, file, callback) => fileFilter(registrationFields[file.fieldname] || { extensions: [] })(_req, file, callback),
}).fields(Object.entries(registrationFields).map(([name, value]) => ({ name, maxCount: value.maxCount }))));

const makeUpload = (fieldName, imagesOnly) => persistParsedUploads(multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: fileFilter({
    imagesOnly,
    extensions: imagesOnly ? ['.jpg', '.jpeg', '.png', '.webp'] : ['.jpg', '.jpeg', '.png', '.webp', '.pdf'],
  }),
}).single(fieldName));

export const uploadProviderPhoto = makeUpload('profilePhoto', true);
export const uploadProviderDocument = makeUpload('file', false);
