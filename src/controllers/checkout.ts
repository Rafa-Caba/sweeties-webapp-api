// controllers/checkout.ts
import { Request, Response } from 'express';
import Order from '../models/Order';
import { sendConfirmationEmail } from '../utils/sendConfirmationEmail';

export const createOrder = async (req: Request, res: Response) => {
    try {
        const { name, email, phone, note, items, total } = req.body;

        if (!name || !email || !phone || !items || !total) {
            return res.status(400).json({ message: 'Campos obligatorios faltantes.' });
        }

        const newOrder = await Order.create({
            name,
            email,
            phone,
            note,
            items,
            total,
            status: 'pendiente',
        });

        // Send confirmation email (optional)
        await sendConfirmationEmail({
            toGuest: email,
            toAdmin: process.env.ADMIN_EMAIL || '',
            order: newOrder,
        });

        res.status(201).json({ message: 'Pedido recibido', orderId: newOrder._id });
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ message: 'Error al procesar el pedido.' });
    }
};
