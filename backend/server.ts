import express, { Request, Response } from 'express';
import cors from 'cors';
import 'dotenv/config';
import connectDB  from './configs/db.js';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import AuthRoutes from './routs/AuthRoutes.js';
import ThumbnailRoutes from './routs/ThumbnailRoutes.js';
import UserRouts from './routs/UserRouts.js';
import { register } from './controllers/MetricsControllers.js';
import { metricsMiddleware } from './middlewares/metricsMiddleware.js';

declare module 'express-session' {
    interface SessionData {
        isLoggedIn: boolean;
        userId: string;
    }
}


await connectDB();

const app = express();

const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(",") || 
[
    'http://localhost',
    'http://localhost:80',
    'http://localhost:5173',
    'http://localhost:3000',
];

const corsOptions = {
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
        // Allow server-to-server requests or tools with no Origin header.
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
            return;
        }
        callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions))
app.options(/.*/, cors(corsOptions));

app.use(session({
    secret: process.env.SESSION_SECRET as string,
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    },
    store: MongoStore.create({
        mongoUrl: process.env.MONGODB_URI as string,
        collectionName: 'sessions'
    }),
}))

app.use(express.json());

// ─── /metrics endpoint — this is what Prometheus scrapes ─────────────────────
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

app.get('/', (req: Request, res: Response) => {
    res.send('Server is Live!');
});

app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({ status: "success" });
});

app.use('/api/auth', AuthRoutes);
app.use('/api/thumbnail', ThumbnailRoutes);
app.use('/api/user', UserRouts);

const port = process.env.PORT || 3000;

if (!process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET is missing");
}

app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
});