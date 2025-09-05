import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './verifyToken';

export const roleGuard = (...allowed: Array<'admin' | 'editor' | 'viewer' | 'guest'>) =>
    (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        const role = req.user?.role;
        if (!role || !allowed.includes(role)) {
            return res.status(403).json({ message: 'No autorizado' });
        }
        next();
    };
