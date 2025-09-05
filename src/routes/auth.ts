import { Router } from 'express';
import { register, login } from '../controllers/auth';
import { logout } from '../controllers/auth';
import { uploadUserImage } from '../middlewares/cloudinary';

const router = Router();

router.post('/register', uploadUserImage.single('image'), register);
router.post('/login', login);
router.delete('/logout', logout);

export default router;
