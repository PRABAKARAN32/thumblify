import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockFindOne,
  mockFindById,
  mockUserSave,
  MockUser,
  mockGenSalt,
  mockHash,
  mockCompare,
} = vi.hoisted(() => {
  const findOne = vi.fn();
  const findById = vi.fn();
  const save = vi.fn();
  const UserCtor = vi.fn(function UserCtor(this: any, payload: any) {
    this.name = payload.name;
    this.email = payload.email;
    this.password = payload.password;
    this._id = 'user-123';
    this.save = save;
  });

  (UserCtor as any).findOne = findOne;
  (UserCtor as any).findById = findById;

  return {
    mockFindOne: findOne,
    mockFindById: findById,
    mockUserSave: save,
    MockUser: UserCtor,
    mockGenSalt: vi.fn(),
    mockHash: vi.fn(),
    mockCompare: vi.fn(),
  };
});

vi.mock('../models/User.js', () => ({
  default: MockUser,
}));

vi.mock('bcrypt', () => ({
  default: {
    genSalt: mockGenSalt,
    hash: mockHash,
    compare: mockCompare,
  },
}));

import {
  loginUser,
  logoutUser,
  registerUser,
  verifyUser,
} from '../controllers/AuthControllers.js';

function mockRes() {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe('AuthControllers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('registerUser returns 400 when email already exists', async () => {
    mockFindOne.mockResolvedValueOnce({ _id: 'existing' });

    const req: any = {
      body: { name: 'Alex', email: 'alex@test.com', password: 'secret' },
      session: {},
    };
    const res = mockRes();

    await registerUser(req, res);

    expect(mockFindOne).toHaveBeenCalledWith({ email: 'alex@test.com' });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'User already exists' });
    expect(mockGenSalt).not.toHaveBeenCalled();
  });

  it('loginUser returns 400 when user does not exist', async () => {
    mockFindOne.mockResolvedValueOnce(null);

    const req: any = {
      body: { email: 'missing@test.com', password: 'secret' },
      session: {},
    };
    const res = mockRes();

    await loginUser(req, res);

    expect(mockFindOne).toHaveBeenCalledWith({ email: 'missing@test.com' });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'User does not exist' });
  });

  it('loginUser returns 400 for invalid credentials', async () => {
    mockFindOne.mockResolvedValueOnce({
      _id: 'user-2',
      name: 'Nina',
      email: 'nina@test.com',
      password: 'hashed-pass',
    });
    mockCompare.mockResolvedValueOnce(false);

    const req: any = {
      body: { email: 'nina@test.com', password: 'wrong-pass' },
      session: {},
    };
    const res = mockRes();

    await loginUser(req, res);

    expect(mockCompare).toHaveBeenCalledWith('wrong-pass', 'hashed-pass');
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ message: 'Invalid credentials' });
  });

  it('loginUser sets session and returns user on success', async () => {
    mockFindOne.mockResolvedValueOnce({
      _id: 'user-3',
      name: 'Sam',
      email: 'sam@test.com',
      password: 'hashed-pass',
    });
    mockCompare.mockResolvedValueOnce(true);

    const req: any = {
      body: { email: 'sam@test.com', password: 'correct-pass' },
      session: {},
    };
    const res = mockRes();

    await loginUser(req, res);

    expect(req.session.isLoggedIn).toBe(true);
    expect(req.session.userId).toBe('user-3');
    expect(res.json).toHaveBeenCalledWith({
      message: 'User logged in successfully',
      user: {
        _id: 'user-3',
        name: 'Sam',
        email: 'sam@test.com',
      },
    });
  });

  it('verifyUser returns 404 when session user is missing', async () => {
    const select = vi.fn().mockResolvedValueOnce(null);
    mockFindById.mockReturnValueOnce({ select });

    const req: any = { session: { userId: 'unknown-id' } };
    const res = mockRes();

    await verifyUser(req, res);

    expect(mockFindById).toHaveBeenCalledWith('unknown-id');
    expect(select).toHaveBeenCalledWith('-password');
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ message: 'User not found' });
  });

  it('logoutUser returns success when session destroy succeeds', () => {
    const req: any = {
      session: {
        destroy: vi.fn((cb: (error?: Error | null) => void) => cb(null)),
      },
    };
    const res = mockRes();

    logoutUser(req, res);

    expect(req.session.destroy).toHaveBeenCalledOnce();
    expect(res.json).toHaveBeenCalledWith({ message: 'User logged out successfully' });
  });

  it('registerUser creates account, hashes password, and sets session', async () => {
    mockFindOne.mockResolvedValueOnce(null);
    mockGenSalt.mockResolvedValueOnce('salt-10');
    mockHash.mockResolvedValueOnce('hashed-value');
    mockUserSave.mockResolvedValueOnce(undefined);

    const req: any = {
      body: { name: 'Priya', email: 'priya@test.com', password: 'raw-pass' },
      session: {},
    };
    const res = mockRes();

    await registerUser(req, res);

    expect(mockGenSalt).toHaveBeenCalledWith(10);
    expect(mockHash).toHaveBeenCalledWith('raw-pass', 'salt-10');
    expect(MockUser).toHaveBeenCalledWith({
      name: 'Priya',
      email: 'priya@test.com',
      password: 'hashed-value',
    });
    expect(req.session.isLoggedIn).toBe(true);
    expect(req.session.userId).toBe('user-123');
    expect(res.json).toHaveBeenCalledWith({
      message: 'User registered successfully',
      user: {
        _id: 'user-123',
        name: 'Priya',
        email: 'priya@test.com',
      },
    });
  });
});
