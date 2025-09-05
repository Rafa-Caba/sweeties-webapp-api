import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import cloudinary from '../config/cloudinary';

// Upload profile picture
export const uploadUserImage = multer({
    storage: new CloudinaryStorage({
        cloudinary,
        params: {
            folder: 'sweeties-crochet/users',
            allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
            public_id: (req: Express.Request, file: Express.Multer.File): string => {
                const name = file.originalname.split('.')[0];
                return `usuario_${name}_${Date.now()}`;
            },
            transformation: [{ width: 1600, height: 1600, crop: 'limit' }],
        } as any,
    }),
});

// 📦 Upload for product items
export const uploadItemImage = multer({
    storage: new CloudinaryStorage({
        cloudinary,
        params: {
            folder: 'sweeties-crochet/items',
            allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
            public_id: (req: Express.Request, file: Express.Multer.File): string => {
                const name = file.originalname.split('.')[0];
                return `item_${name}_${Date.now()}`;
            },
            transformation: [{ width: 1600, height: 1600, crop: 'limit' }],
        } as any,
    }),
});

// 📦 Upload for Admin Settings
export const uploadSettingsImages = multer({
    storage: new CloudinaryStorage({
        cloudinary,
        params: {
            folder: 'sweeties-crochet/admin-settings',
            allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'ico'],
            public_id: (_req: Express.Request, file: Express.Multer.File): string => {
                const base = file.originalname.split('.')[0];
                return `settings_${base}_${Date.now()}`;
            },
            transformation: [{ width: 1600, height: 1600, crop: 'limit' }],
        } as any,
    }),
});