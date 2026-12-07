import { Router } from 'express';
import { login, logout, me, register } from '../controllers/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import { uploadProviderRegistration } from '../middleware/providerUpload.js';
import validateRequest from '../middleware/validateRequest.js';
import { validateLogin, validateRegistration } from '../validators/authValidators.js';

const router = Router();

router.post('/register', uploadProviderRegistration, validateRegistration, validateRequest, register);
router.post('/login', validateLogin, validateRequest, login);
router.post('/logout', logout);
router.get('/me', authMiddleware, me);

export default router;
