import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import session from 'express-session';
import express from 'express';
import AuthRoutes from '../routs/AuthRoutes.js';

// ─── App factory ────────────────────────────────────────────────────────────

function createApp() {
    const app = express();

    app.use(express.json());

    app.use(
        session({
            secret: 'test-secret',
            resave: false,
            saveUninitialized: false,
            cookie: { secure: false },
        }),
    );

    app.use('/api/auth', AuthRoutes);

    return app;
}

// ─── DB lifecycle ────────────────────────────────────────────────────────────

let app: express.Express;

const MONGO_URI =
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/testdb';

beforeAll(async () => {
    // Retry connection (Mongo service may take time to start in CI)
    let retries = 10;

    while (retries) {
        try {
            await mongoose.connect(MONGO_URI);
            break;
        } catch (err) {
            console.log('MongoDB not ready, retrying...');
            await new Promise((res) => setTimeout(res, 1000));
            retries--;
        }
    }

    if (retries === 0) {
        throw new Error('MongoDB connection failed');
    }

    app = createApp();
});

afterEach(async () => {
    const collections = mongoose.connection.collections;

    for (const key in collections) {
        await collections[key].deleteMany({});
    }
});

afterAll(async () => {
    await mongoose.disconnect();
});

// ─── Test helpers ─────────────────────────────────────────────────────────────

const testUser = {
    name: 'Arjun Test',
    email: 'arjun@test.com',
    password: 'strongpassword123',
};

async function registerAndGetAgent() {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(testUser);
    return agent;
}

// ─────────────────────────────────────────────────────────────────────────────
//  POST /api/auth/register
// ─────────────────────────────────────────────────────────────────────────────

describe('POST /api/auth/register', () => {

    it('registers a new user and returns 200 with user data', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send(testUser);

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('User registered successfully');

        expect(res.body.user).toMatchObject({
            name: testUser.name,
            email: testUser.email,
        });

        expect(res.body.user.password).toBeUndefined();
        expect(res.body.user._id).toBeTruthy();
    });

    it('returns 400 when the same email is registered twice', async () => {
        await request(app).post('/api/auth/register').send(testUser);

        const res = await request(app)
            .post('/api/auth/register')
            .send(testUser);

        expect(res.status).toBe(400);
        expect(res.body.message).toBe('User already exists');
    });

    it('stores a hashed password in the DB — never plain text', async () => {
        await request(app).post('/api/auth/register').send(testUser);

        const User = mongoose.connection.collection('users');
        const savedUser = await User.findOne({ email: testUser.email });

        expect(savedUser).not.toBeNull();
        expect(savedUser!.password).not.toBe(testUser.password);
        expect(savedUser!.password).toMatch(/^\$2b\$/);
    });

    it('sets a session cookie after successful registration', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send(testUser);

        expect(res.headers['set-cookie']).toBeDefined();
    });

});

// ─────────────────────────────────────────────────────────────────────────────
//  POST /api/auth/login
// ─────────────────────────────────────────────────────────────────────────────

describe('POST /api/auth/login', () => {

    beforeEach(async () => {
        await request(app).post('/api/auth/register').send(testUser);
    });

    it('logs in with correct credentials and returns user data', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: testUser.email, password: testUser.password });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('User logged in successfully');
    });

    it('returns 400 when user does not exist', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'nobody@test.com', password: 'anything' });

        expect(res.status).toBe(400);
    });

    it('returns 400 when password is wrong', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: testUser.email, password: 'wrongpassword' });

        expect(res.status).toBe(400);
    });

});

// ─────────────────────────────────────────────────────────────────────────────
//  GET /api/auth/verify
// ─────────────────────────────────────────────────────────────────────────────

describe('GET /api/auth/verify', () => {

    it('returns user data when session is active', async () => {
        const agent = await registerAndGetAgent();

        const res = await agent.get('/api/auth/verify');

        expect(res.status).toBe(200);
    });

    it('returns 401 when not logged in', async () => {
        const res = await request(app).get('/api/auth/verify');

        expect(res.status).toBe(401);
    });

});

// ─────────────────────────────────────────────────────────────────────────────
//  POST /api/auth/logout
// ─────────────────────────────────────────────────────────────────────────────

describe('POST /api/auth/logout', () => {

    it('logs out successfully', async () => {
        const agent = await registerAndGetAgent();

        const res = await agent.post('/api/auth/logout');

        expect(res.status).toBe(200);
    });

    it('returns 401 when no session', async () => {
        const res = await request(app).post('/api/auth/logout');

        expect(res.status).toBe(401);
    });

});