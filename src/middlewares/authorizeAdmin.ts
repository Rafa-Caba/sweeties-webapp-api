import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from './verifyToken';
import User from '../models/User';


export const authorizeAdmin = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.user?.id;
        if (!userId) return res.status(401).json({ message: 'No autorizado' });

        const user = await User.findById(userId).select('role');
        if (!user || user.role !== 'admin') {
            return res.status(403).json({ message: 'No autorizado' });
        }

        next();
    } catch (err) {
        return res.status(500).json({ message: 'Error de autorización' });
    }
};
