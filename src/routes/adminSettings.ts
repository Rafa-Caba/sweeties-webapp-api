import { Router } from 'express';
import verifyToken from '../middlewares/verifyToken';
import { roleGuard } from '../middlewares/roleGuard';
import {
    getAdminSettings,
    getPublicSettings,
    updateAdminSettings,
} from '../controllers/adminSettings';
import { uploadSettingsImages } from '../middlewares/cloudinary';

const router = Router();

// Public (read-only)
router.get('/public', getPublicSettings);

// Admin (read + update)
router.get('/', verifyToken, roleGuard('admin'), getAdminSettings);

router.put(
    '/',
    verifyToken,
    roleGuard('admin'),
    uploadSettingsImages.fields([
        { name: 'logoLight', maxCount: 1 },
        { name: 'logoDark', maxCount: 1 },
        { name: 'favicon', maxCount: 1 },
        { name: 'ogImage', maxCount: 1 },
    ]),
    updateAdminSettings
);

export default router;
