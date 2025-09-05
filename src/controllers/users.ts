import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { AuthenticatedRequest } from '../middlewares/verifyToken';
import { deleteFromCloudinary } from '../utils/deleteFromCloudinary';
import User from '../models/User';
import { CloudinaryFile } from '../types/cloudinary';

// CREATE controller
export const createUser = async (req: AuthenticatedRequest, res: Response) => {
    try {
        if (req.user?.role !== 'admin') {
            return res.status(403).json({ message: 'No autorizado' });
        }

        const { name, username, email, password, role, bio } = req.body;

        if (!name || !username || !email || !password || !bio) {
            return res.status(400).json({ message: 'Faltan campos requeridos' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // 👇 Get uploaded image from multer
        const image = req.file as CloudinaryFile | undefined;

        const newUser = new User({
            name,
            username,
            email,
            password: hashedPassword,
            role: role || 'guest',
            bio,
            imageUrl: image?.path || '',
            imagePublicId: image?.filename || image?.public_id || '',
        });

        const savedUser = await newUser.save();
        res.status(201).json(savedUser);
    } catch (error) {
        res.status(500).json({ message: 'Error al crear el usuario' });
    }
};

// GET controllers
export const getUserProfile = async (req: Request, res: Response) => {
    const userId = (req as any).user?.id;
    try {
        const user = await User.findById(userId).select('-password');
        if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });
        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: 'Error al obtener el perfil' });
    }
};

export const getAllUsers = async (req: AuthenticatedRequest, res: Response) => {
    try {
        if (req.user?.role !== 'admin') {
            return res.status(403).json({ message: 'No autorizado' });
        }

        const users = await User.find().select('-password');

        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ message: 'Error al obtener los usuarios' });
    }
};

export const getUserById = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    try {
        const user = await User.findById(id).select('-password');

        if (!user) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }

        // Permitir si es admin o el dueño del perfil
        if (req.user?.role !== 'admin' && req.user?.id !== id) {
            return res.status(403).json({ message: 'No autorizado' });
        }

        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({ message: 'Error al obtener el usuario' });
    }
};

// PUT controller
export const updateUserById = async (req: Request, res: Response) => {
    const { id } = req.params;
    const updates = req.body;
    const file = req.file as CloudinaryFile;

    try {

        if (file) {
            if (updates.imagePublicId) {
                await deleteFromCloudinary(updates.imagePublicId);
            }
            updates.imageUrl = file.path;
            updates.imagePublicId = file.filename || file.public_id;
        }

        const updatedUser = await User.findByIdAndUpdate(id, updates, { new: true });

        res.status(200).json(updatedUser);
    } catch (error) {
        res.status(500).json({ message: 'Error al actualizar el usuario' });
    }
};

// DELETE controllers
export const deleteUserById = async (req: AuthenticatedRequest, res: Response) => {
    const { id } = req.params;

    try {
        const user = await User.findById(id);
        if (!user) return res.status(404).json({ message: 'Usuario no encontrado' });

        if (req.user?.role !== 'admin') {
            return res.status(403).json({ message: 'No autorizado' });
        }

        // Eliminar imagen de Cloudinary si existe
        if (user.imagePublicId) {
            await deleteFromCloudinary(user.imagePublicId);
        }

        await user.deleteOne();

        res.status(200).json({ message: 'Usuario eliminado exitosamente' });
    } catch (error) {
        res.status(500).json({ message: 'Error al eliminar el usuario' });
    }
};
