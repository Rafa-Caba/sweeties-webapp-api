import dotenv from 'dotenv';
dotenv.config();

import express, { Application } from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';

import authRoutes from './routes/auth';
import refreshRoutes from './routes/refresh';
import userRoutes from './routes/users';
import checkoutRoutes from './routes/checkout';
import adminOrdersRoutes from './routes/adminOrders';
import adminSettingsRoutes from './routes/adminSettings';
import itemRoutes from './routes/items';
import { ensureAdminSettingsSingleton } from './utils/ensureAdminSettings';

const app: Application = express();

// Security & perf
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(compression());
app.use(morgan('dev'));

// CORS
app.use(cors({
    origin: [
        'http://localhost:5173',
        'https://sweeties-crochet.vercel.app',
        /\.vercel\.app$/ // preview deployments
    ],
    credentials: true
}));

app.set('trust proxy', 1);

// Parsers
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health
app.get('/health', (_req, res) => res.json({ ok: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/auth/refresh', refreshRoutes);
app.use('/api/admin/users', userRoutes);
app.use('/api/admin/orders', adminOrdersRoutes);
app.use('/api/admin-settings', adminSettingsRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/items', itemRoutes);

// 404
app.use((req, res) => res.status(404).json({ message: 'Not Found' }));

// Error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('Unhandled error:', err);
    res.status(err.status || 500).json({ message: err.message || 'Internal Server Error' });
});

const PORT = Number(process.env.PORT || 4000);
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
    console.error('Falta MONGO_URI en el archivo .env');
    process.exit(1);
}

(async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('🟢 Connected to MongoDB Atlas');

        await mongoose.connection.db?.admin().ping();
        await ensureAdminSettingsSingleton();
        console.log('[AdminSettings] Singleton ready.');

        const server = app.listen(PORT, () => {
            console.log(`🚀 Server running on http://localhost:${PORT}`);
        });

        const shutdown = async (signal: string) => {
            console.log(`\n${signal} received. Shutting down…`);
            server.close(() => console.log('HTTP server closed.'));
            await mongoose.connection.close();
            console.log('Mongo connection closed.');
            process.exit(0);
        };

        process.on('SIGINT', () => void shutdown('SIGINT'));
        process.on('SIGTERM', () => void shutdown('SIGTERM'));
        process.on('unhandledRejection', (reason) => {
            console.error('Unhandled Rejection:', reason);
        });
    } catch (err) {
        console.error('🔴 Startup error:', err);
        process.exit(1);
    }
})();

export default app;
