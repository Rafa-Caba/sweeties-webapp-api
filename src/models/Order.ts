import { Schema, model, Document } from 'mongoose';

export interface IOrderItem {
    id: string;
    name: string;
    price: number;
    quantity: number;
}

export interface IOrder extends Document {
    name: string;
    email: string;
    phone: string;
    note?: string;
    items: IOrderItem[];
    total: number;
    status: 'pendiente' | 'enviado' | 'entregado';
    createdAt: Date;
    updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
    {
        id: { type: String, required: true },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
    },
    { _id: false }
);

const OrderSchema = new Schema<IOrder>(
    {
        name: { type: String, required: true },
        email: { type: String, required: true },
        phone: { type: String, required: true },
        note: { type: String },
        items: { type: [OrderItemSchema], required: true },
        total: { type: Number, required: true },
        status: {
            type: String,
            enum: ['pendiente', 'enviado', 'entregado'],
            default: 'pendiente',
        },
    },
    { timestamps: true }
);

const Order = model<IOrder>('Order', OrderSchema);
export default Order;
