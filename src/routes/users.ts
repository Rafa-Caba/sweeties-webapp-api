import { Router } from 'express';
import verifyToken from '../middlewares/verifyToken';
import { createUser, deleteUserById, getAllUsers, getUserById, getUserProfile, updateUserById } from '../controllers/users';
import { uploadUserImage } from '../middlewares/cloudinary';

const router = Router();

router.post('/', verifyToken, uploadUserImage.single('image'), createUser);
router.get('/profile', verifyToken, getUserProfile);
router.get('/:id', verifyToken, getUserById);
router.get('/', verifyToken, getAllUsers);
router.put('/:id', verifyToken, uploadUserImage.single('image'), updateUserById);
router.delete('/:id', verifyToken, deleteUserById);

export default router;
