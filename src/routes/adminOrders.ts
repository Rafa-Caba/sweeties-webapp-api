import { Router } from 'express';
import verifyToken from '../middlewares/verifyToken';
import { getAllOrders, updateOrderStatus } from '../controllers/adminOrders';

const router = Router();

router.get('/', verifyToken, getAllOrders);
router.patch('/:id', verifyToken, updateOrderStatus);

export default router;
