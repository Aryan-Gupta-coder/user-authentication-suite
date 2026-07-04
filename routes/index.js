import { Router } from 'express';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';

const router = Router();

// Mount authentication sub-routes under /api/auth
router.use('/auth', authRoutes);

// Mount user profile and administration sub-routes under /api/users
router.use('/users', userRoutes);

export default router;
