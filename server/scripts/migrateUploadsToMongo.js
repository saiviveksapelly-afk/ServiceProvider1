import dotenv from 'dotenv';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Provider from '../src/models/Provider.js';
import PrivateFile from '../src/models/PrivateFile.js';
import connectDB, { disconnectDB } from '../src/config/db.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const uploadsDirectory = path.resolve(fileURLToPath(new URL('../uploads/private/', import.meta.url)));
const contentTypeFor = (name) => ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.pdf': 'application/pdf' })[path.extname(name).toLowerCase()];

const migrate = async () => {
  await connectDB();
  try {
    const providers = await Provider.find().select('profilePhoto documents.filePath documents.fileName');
    const referenced = new Map();
    for (const provider of providers) {
      if (provider.profilePhoto) referenced.set(provider.profilePhoto, path.basename(provider.profilePhoto));
      for (const document of provider.documents) {
        if (document.filePath) referenced.set(document.filePath, document.fileName || path.basename(document.filePath));
      }
    }

    let migrated = 0;
    let alreadyStored = 0;
    for (const [key, originalName] of referenced) {
      if (path.basename(key) !== key) throw new Error(`Unsafe stored file path: ${key}.`);
      if (await PrivateFile.exists({ _id: key })) { alreadyStored += 1; continue; }
      const data = await fs.readFile(path.join(uploadsDirectory, key));
      const contentType = contentTypeFor(key);
      if (!contentType) throw new Error(`Cannot determine content type for ${key}.`);
      await PrivateFile.create({ _id: key, originalName, contentType, data });
      migrated += 1;
    }
    console.log(`Upload migration complete: ${migrated} file(s) copied, ${alreadyStored} already in MongoDB.`);
  } finally {
    await disconnectDB();
  }
};

migrate().catch((error) => {
  console.error(`Upload migration failed: ${error.message}`);
  process.exitCode = 1;
});
