import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import PrivateFile from '../models/PrivateFile.js';

const localUploadsDirectory = path.resolve(fileURLToPath(new URL('../../uploads/private/', import.meta.url)));
const contentTypeFor = (name) => ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf' })[path.extname(name).toLowerCase()];
const isWorker = (env) => env?.RUNTIME_TARGET === 'cloudflare-workers';

export const createStoredFileName = (mimeType) => {
  const extension = ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'application/pdf': '.pdf' })[mimeType];
  if (!extension) throw new Error('Unsupported private file type.');
  return `${crypto.randomUUID()}${extension}`;
};

export const storePrivateFile = async (file) => {
  const name = file.filename || createStoredFileName(file.mimetype);
  await PrivateFile.create({
    _id: name,
    originalName: path.basename(file.originalname || name).slice(0, 255),
    contentType: file.mimetype || contentTypeFor(name) || 'application/octet-stream',
    data: file.buffer,
  });
  return name;
};

const safeName = (name) => typeof name === 'string' && path.basename(name) === name;

export const deletePrivateFile = async (name, env) => {
  if (!safeName(name)) return;
  const deleted = await PrivateFile.findByIdAndDelete(name);
  if (deleted || isWorker(env)) return;
  const fs = await import('node:fs/promises');
  try { await fs.unlink(path.join(localUploadsDirectory, name)); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
};

export const readPrivateFile = async (name, env) => {
  if (!safeName(name)) return null;
  const asset = await PrivateFile.findById(name).select('data contentType').exec();
  if (asset) return { body: asset.data, contentType: asset.contentType || contentTypeFor(name) };
  if (isWorker(env)) return null;

  // Keep previously uploaded local files accessible during local development.
  const fs = await import('node:fs/promises');
  try {
    const body = await fs.readFile(path.join(localUploadsDirectory, name));
    return { body, contentType: contentTypeFor(name) };
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
};
