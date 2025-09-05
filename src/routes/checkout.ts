import { Router } from 'express';
import { createOrder } from '../controllers/checkout';

const router = Router();

router.post('/', createOrder);

export default router;