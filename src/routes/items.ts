import { Router } from 'express';
import {
    getAllItems,
    getItemById,
    createItem,
    updateItem,
    deleteItem
} from '../controllers/items';
import verifyToken from '../middlewares/verifyToken';
import { uploadItemImage } from '../middlewares/cloudinary';
import { authorizeAdmin } from '../middlewares/authorizeAdmin';

const router = Router();

router.get('/', getAllItems);
router.get('/:id', getItemById);

router.post('/', verifyToken, authorizeAdmin,
    uploadItemImage.fields([
        { name: 'image', maxCount: 1 },
        { name: 'sprites', maxCount: 10 },
    ]),
    createItem
);

router.put('/:id', verifyToken, authorizeAdmin,
    uploadItemImage.fields([
        { name: 'image', maxCount: 1 },
        { name: 'sprites', maxCount: 10 },
    ]),
    updateItem
);
router.delete('/:id', verifyToken, authorizeAdmin, deleteItem);

export default router;
