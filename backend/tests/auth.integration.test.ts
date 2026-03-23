import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import session from 'express-session';
import express from 'express';
import AuthRoutes from '../routs/AuthRoutes.js';

// ─── App factory ────────────────────────────────────────────────────────────
// We build a minimal Express app here instead of importing server.ts directly.
// server.ts calls connectDB() and app.listen() at the module top level, which
// would fight with the in-memory DB we set up below. This factory gives us a
// clean, self-contained app for every test run.

function createApp() {
    const app = express();

    app.use(express.json());

    // Use a simple in-memory session store for tests (no MongoStore needed)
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
// MongoMemoryServer spins up a real MongoDB instance in memory.
// It starts before any test runs and stops after all tests finish.
// Each test cleans up its own data in afterEach so tests don't affect each other.

let mongoServer: MongoMemoryServer;
let app: express.Express;

beforeAll(async () => {
    // 1. Start the in-memory MongoDB server
    mongoServer = await MongoMemoryServer.create();

    // 2. Connect Mongoose to it (not your real DB — the in-memory one)
    await mongoose.connect(mongoServer.getUri());

    // 3. Create the Express app
    app = createApp();
});

afterEach(async () => {
    // Drop all collections after each test so every test starts with a clean DB.
    // This prevents a user created in test 1 from affecting test 2.
    const collections = mongoose.connection.collections;
    for (const key in collections) {
        await collections[key].deleteMany({});
    }
});

afterAll(async () => {
    // Disconnect Mongoose and stop the in-memory server when all tests are done
    await mongoose.disconnect();
    await mongoServer.stop();
});

// ─── Test helpers ─────────────────────────────────────────────────────────────

const testUser = {
    name: 'Arjun Test',
    email: 'arjun@test.com',
    password: 'strongpassword123',
};

// Registers a user and returns the supertest agent (which keeps cookies/session)
async function registerAndGetAgent() {
    const agent = request.agent(app); // agent preserves cookies across requests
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

        // Should return user object — without the password
        expect(res.body.user).toMatchObject({
            name: testUser.name,
            email: testUser.email,
        });
        expect(res.body.user.password).toBeUndefined();
        expect(res.body.user._id).toBeTruthy();
    });

    it('returns 400 when the same email is registered twice', async () => {
        // First registration — should succeed
        await request(app).post('/api/auth/register').send(testUser);

        // Second registration with same email — should fail
        const res = await request(app)
            .post('/api/auth/register')
            .send(testUser);

        expect(res.status).toBe(400);
        expect(res.body.message).toBe('User already exists');
    });

    it('stores a hashed password in the DB — never plain text', async () => {
        await request(app).post('/api/auth/register').send(testUser);

        // Reach into the DB directly and check the stored password
        const User = mongoose.connection.collection('users');
        const savedUser = await User.findOne({ email: testUser.email });

        expect(savedUser).not.toBeNull();
        // The stored password must NOT equal the raw password
        expect(savedUser!.password).not.toBe(testUser.password);
        // A bcrypt hash always starts with $2b$
        expect(savedUser!.password).toMatch(/^\$2b\$/);
    });

    it('sets a session cookie after successful registration', async () => {
        const res = await request(app)
            .post('/api/auth/register')
            .send(testUser);

        // Express-session sets a Set-Cookie header
        expect(res.headers['set-cookie']).toBeDefined();
    });

});

// ─────────────────────────────────────────────────────────────────────────────
//  POST /api/auth/login
// ─────────────────────────────────────────────────────────────────────────────

describe('POST /api/auth/login', () => {

    beforeEach(async () => {
        // Pre-register the test user before every login test
        await request(app).post('/api/auth/register').send(testUser);
    });

    it('logs in with correct credentials and returns user data', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: testUser.email, password: testUser.password });

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('User logged in successfully');
        expect(res.body.user).toMatchObject({
            name: testUser.name,
            email: testUser.email,
        });
        // Password must never come back in any response
        expect(res.body.user.password).toBeUndefined();
    });

    it('returns 400 when user does not exist', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: 'nobody@test.com', password: 'anything' });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe('User does not exist');
    });

    it('returns 400 when password is wrong', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: testUser.email, password: 'wrongpassword' });

        expect(res.status).toBe(400);
        expect(res.body.message).toBe('Invalid credentials');
    });

    it('sets a session cookie on successful login', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({ email: testUser.email, password: testUser.password });

        expect(res.headers['set-cookie']).toBeDefined();
    });

});

// ─────────────────────────────────────────────────────────────────────────────
//  GET /api/auth/verify  (protected route)
// ─────────────────────────────────────────────────────────────────────────────

describe('GET /api/auth/verify', () => {

    it('returns user data when session is active', async () => {
        // Use an agent so the session cookie is carried across requests
        const agent = await registerAndGetAgent();

        const res = await agent.get('/api/auth/verify');

        expect(res.status).toBe(200);
        expect(res.body.user).toMatchObject({
            name: testUser.name,
            email: testUser.email,
        });
        // Password must be excluded (we do .select('-password') in the controller)
        expect(res.body.user.password).toBeUndefined();
    });

    it('returns 401 when there is no session (not logged in)', async () => {
        // Plain request(app) — no cookies, no session
        const res = await request(app).get('/api/auth/verify');

        expect(res.status).toBe(401);
        expect(res.body.message).toBe('You are not Logged In');
    });

});

// ─────────────────────────────────────────────────────────────────────────────
//  POST /api/auth/logout  (protected route)
// ─────────────────────────────────────────────────────────────────────────────

describe('POST /api/auth/logout', () => {

    it('logs out successfully and returns success message', async () => {
        const agent = await registerAndGetAgent();

        const res = await agent.post('/api/auth/logout');

        expect(res.status).toBe(200);
        expect(res.body.message).toBe('User logged out successfully');
    });

    it('verify returns 401 after logout — session is destroyed', async () => {
        const agent = await registerAndGetAgent();

        // Confirm logged in
        const before = await agent.get('/api/auth/verify');
        expect(before.status).toBe(200);

        // Logout
        await agent.post('/api/auth/logout');

        // Now verify should fail — session is gone
        const after = await agent.get('/api/auth/verify');
        expect(after.status).toBe(401);
    });

    it('returns 401 when trying to logout without a session', async () => {
        const res = await request(app).post('/api/auth/logout');
        expect(res.status).toBe(401);
    });

});