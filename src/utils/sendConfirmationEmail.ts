// utils/email/sendConfirmationEmail.ts
import nodemailer from 'nodemailer';
import { IOrder } from '../models/Order';


interface SendEmailParams {
    toGuest: string;
    toAdmin: string;
    order: IOrder;
}

export const sendConfirmationEmail = async ({ toGuest, toAdmin, order }: SendEmailParams) => {
    const transporter = nodemailer.createTransport({
        service: 'gmail', // Or use SMTP
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS,
        },
    });

    const itemsList = order.items.map(item =>
        `${item.quantity} x ${item.name} - $${item.price.toFixed(2)} c/u`
    ).join('\n');

    const htmlBody = `
        <h2>Gracias por tu pedido, ${order.name} 🧸</h2>
        <p>Hemos recibido tu pedido con los siguientes detalles:</p>
        <pre>${itemsList}</pre>
        <p><strong>Total:</strong> $${order.total.toFixed(2)} MXN</p>
        <p>Te contactaremos a tu número: ${order.phone}</p>
        <p>Nota: ${order.note || 'Sin nota adicional'}</p>
    `;

    const mailOptionsGuest = {
        from: process.env.EMAIL_USER,
        to: toGuest,
        subject: '🧾 Confirmación de tu pedido - Sweeties | Crochet Arts',
        html: htmlBody,
    };

    const mailOptionsAdmin = {
        from: process.env.EMAIL_USER,
        to: toAdmin,
        subject: `🧶 Nuevo pedido recibido de ${order.name}`,
        html: htmlBody,
    };

    await transporter.sendMail(mailOptionsGuest);
    await transporter.sendMail(mailOptionsAdmin);
};