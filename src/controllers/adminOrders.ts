import { Request, Response } from 'express';
import Order from '../models/Order';

// GET /api/admin/orders
export const getAllOrders = async (_req: Request, res: Response) => {
    try {
        const orders = await Order.find().sort({ createdAt: -1 });
        res.status(200).json(orders);
    } catch (error) {
        console.error('Error fetching orders:', error);
        res.status(500).json({ message: 'Error al obtener los pedidos.' });
    }
};

// PATCH /api/admin/orders/:id
export const updateOrderStatus = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pendiente', 'enviado', 'entregado'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: 'Estado inválido.' });
    }

    try {
        const updated = await Order.findByIdAndUpdate(
            id,
            { status },
            { new: true }
        );

        if (!updated) {
            return res.status(404).json({ message: 'Pedido no encontrado.' });
        }

        res.status(200).json(updated);
    } catch (error) {
        console.error('Error updating order status:', error);
        res.status(500).json({ message: 'Error al actualizar el estado.' });
    }
};
