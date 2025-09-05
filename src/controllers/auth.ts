import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import RefreshToken from '../models/RefreshToken';
import { CloudinaryFile } from '../types/cloudinary';

const JWT_SECRET = process.env.JWT_SECRET as string;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET as string;


export const register = async (req: Request, res: Response) => {
    const { name, username, email, password, bio } = req.body;
    const file = req.file as CloudinaryFile;

    try {
        const existingUser = await User.findOne({ $or: [{ email }, { username }] });
        if (existingUser) {
            return res.status(400).json({ message: 'Email o usuario ya registrado' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = await User.create({
            name,
            username: username.toLowerCase(),
            email,
            password: hashedPassword,
            bio,
            imageUrl: file?.path || '',
            imagePublicId: file?.filename || file?.public_id || '',
        });

        res.status(201).json(newUser);
    } catch (err) {
        console.error('❌ Register error:', err);
        res.status(500).json({ message: 'Error al registrar usuario' });
    }
};

export const login = async (req: Request, res: Response) => {
    const { username: emailOrUsername, password } = req.body;

    try {
        const user = await User.findOne({
            $or: [{ email: emailOrUsername }, { username: emailOrUsername }]
        });

        if (!user) return res.status(400).json({ message: 'Credenciales incorrectas' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Credenciales incorrectas' });

        const token = jwt.sign(
            { id: user._id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '3d' }
        );

        const refreshToken = jwt.sign(
            { id: user._id, username: user.username },
            JWT_REFRESH_SECRET,
            { expiresIn: '7d' }
        );

        await RefreshToken.create({ token: refreshToken, userId: user._id });

        res.status(200).json({
            user: {
                id: user._id,
                name: user.name,
                username: user.username,
                email: user.email,
                role: user.role,
                imageUrl: user.imageUrl
            },
            token,
            refreshToken
        });
    } catch (err) {
        res.status(500).json({ message: 'Error al iniciar sesión' });
    }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
    const { token } = req.body;

    try {
        await RefreshToken.deleteOne({ token });

        res.json({ mensaje: 'Logout successful' });
    } catch (error: any) {
        res.status(500).json({ mensaje: error.message });
    }
};