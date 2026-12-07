import { Router } from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import roleMiddleware from '../middleware/roleMiddleware.js';
import { approveProvider, getDashboard, getProvider, getProviderDocument, getProviderPhoto, listProviders, rejectProvider } from '../controllers/adminController.js';

const router = Router();
router.use(authMiddleware, roleMiddleware('admin'));
router.get('/dashboard', getDashboard);
router.get('/providers', listProviders);
router.get('/providers/:id/documents/:documentId', getProviderDocument);
router.get('/providers/:id/photo', getProviderPhoto);
router.get('/providers/:id', getProvider);
router.patch('/providers/:id/approve', approveProvider);
router.patch('/providers/:id/reject', rejectProvider);

export default router;
