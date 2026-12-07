import { Router } from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';
import { uploadProviderDocument, uploadProviderPhoto } from '../middleware/providerUpload.js';
import { addDocument, deleteDocument, getDocument, getMe, getPhoto, getStatus, submitApplication, updateMe } from '../controllers/providerController.js';

const router = Router();
router.use(authMiddleware, roleMiddleware('provider'));
router.get('/me', getMe);
router.put('/me', uploadProviderPhoto, updateMe);
router.post('/me/documents', uploadProviderDocument, addDocument);
router.get('/me/documents/:documentId', getDocument);
router.delete('/me/documents/:documentId', deleteDocument);
router.get('/me/photo', getPhoto);
router.post('/me/submit', submitApplication);
router.get('/me/status', getStatus);

export default router;
