import { beforeEach, describe, expect, it, vi } from 'vitest';

// ─── Hoist all mocks ──────────────────────────────────────────────────────────
// vi.hoisted() runs before any import, which is required so that vi.mock()
// factory functions can reference these variables safely.

const {
    mockThumbnailCreate,
    mockThumbnailSave,
    mockThumbnailFindOneAndDelete,
    MockThumbnail,
    mockGenerateContent,
    mockCloudinaryUpload,
    mockFsWriteFileSync,
    mockFsMkdirSync,
    mockFsUnlinkSync,
} = vi.hoisted(() => {
    // ── Thumbnail model mock ──────────────────────────────────────────────────
    const save = vi.fn();
    const create = vi.fn();
    const findOneAndDelete = vi.fn();

    // Thumbnail.create() resolves with a document that has a .save() method
    // We'll override the resolved value per-test where needed
    create.mockResolvedValue({
        _id: 'thumb-001',
        userId: 'user-123',
        title: 'Test Thumbnail',
        isGenerating: true,
        save,
    });

    return {
        mockThumbnailCreate:          create,
        mockThumbnailSave:            save,
        mockThumbnailFindOneAndDelete: findOneAndDelete,
        MockThumbnail:                { create, findOneAndDelete },
        mockGenerateContent:          vi.fn(),
        mockCloudinaryUpload:         vi.fn(),
        mockFsWriteFileSync:          vi.fn(),
        mockFsMkdirSync:              vi.fn(),
        mockFsUnlinkSync:             vi.fn(),
    };
});

// ─── Module mocks ─────────────────────────────────────────────────────────────

vi.mock('../models/Thumbnail.js', () => ({ default: MockThumbnail }));

vi.mock('../configs/ai.js', () => ({
    default: {
        models: { generateContent: mockGenerateContent },
    },
}));

vi.mock('cloudinary', () => ({
    v2: {
        uploader: { upload: mockCloudinaryUpload },
    },
}));

// Mock the entire 'fs' module — we never want real disk writes in tests
vi.mock('fs', () => ({
    default: {
        writeFileSync: mockFsWriteFileSync,
        mkdirSync:     mockFsMkdirSync,
        unlinkSync:    mockFsUnlinkSync,
    },
    writeFileSync: mockFsWriteFileSync,
    mkdirSync:     mockFsMkdirSync,
    unlinkSync:    mockFsUnlinkSync,
}));

// ─── Import controllers AFTER mocks are set up ────────────────────────────────

import { deleteThumbnail, generateThumbnail } from '../controllers/ThumbnailController.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function mockRes() {
    const res: any = {};
    res.status = vi.fn().mockReturnValue(res);
    res.json   = vi.fn().mockReturnValue(res);
    return res;
}

// A minimal valid AI response that returns a base64 image string
function makeAIResponse(dataOverride?: any) {
    return {
        candidates: [{
            content: {
                parts: [{
                    inlineData: {
                        data: dataOverride ?? Buffer.from('fake-image-bytes').toString('base64'),
                    },
                }],
            },
        }],
    };
}

// ─── Base request body used across generate tests ─────────────────────────────

const baseBody = {
    title:        'How to Code in 2025',
    prompt:       'Show a developer at a desk',
    style:        'Bold & Graphic',
    aspect_ratio: '16:9',
    color_scheme: 'vibrant',
    text_overlay: true,
};

// ─────────────────────────────────────────────────────────────────────────────
//  generateThumbnail
// ─────────────────────────────────────────────────────────────────────────────

describe('generateThumbnail', () => {

    beforeEach(() => {
        vi.clearAllMocks();

        // Reset Thumbnail.create to return a fresh document with save()
        mockThumbnailCreate.mockResolvedValue({
            _id:         'thumb-001',
            userId:      'user-123',
            title:       baseBody.title,
            isGenerating: true,
            save:        mockThumbnailSave,
        });

        // Default: cloudinary upload succeeds with these URLs (both http and https to test the controller picks secure_url)
        mockCloudinaryUpload.mockResolvedValue({ 
            url: 'http://res.cloudinary.com/test/image.png',       // old http
            secure_url: 'https://res.cloudinary.com/test/image.png' // https
        });

        // Default: AI returns a valid base64 image
        mockGenerateContent.mockResolvedValue(makeAIResponse());
    });

    // ── Happy path ────────────────────────────────────────────────────────────

    it('creates a thumbnail record in DB before calling the AI', async () => {
        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        // Thumbnail.create() must be called first with isGenerating: true
        expect(mockThumbnailCreate).toHaveBeenCalledWith(
            expect.objectContaining({
                userId:      'user-123',
                title:       baseBody.title,
                isGenerating: true,
            }),
        );
    });

    it('calls the AI with a prompt that contains the title and style', async () => {
        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        expect(mockGenerateContent).toHaveBeenCalledOnce();

        const callArg = mockGenerateContent.mock.calls[0][0];

        // The prompt array must include the title
        expect(callArg.contents[0]).toContain(baseBody.title);

        // The model name must match what the controller hardcodes
        expect(callArg.model).toBe('gemini-3-pro-image-preview');

        // Aspect ratio must be forwarded to the image config
        expect(callArg.config.imageConfig.aspectRatio).toBe('16:9');
    });

    it('writes the generated image to disk then uploads to Cloudinary', async () => {
        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        // fs.mkdirSync must be called to ensure the images/ folder exists
        expect(mockFsMkdirSync).toHaveBeenCalledWith('/tmp/images', { recursive: true });

        // fs.writeFileSync must be called with a Buffer
        expect(mockFsWriteFileSync).toHaveBeenCalledOnce();
        const [writePath, writeData] = mockFsWriteFileSync.mock.calls[0];
        expect(writePath).toContain('images');
        expect(writePath).toContain('.png');
        expect(Buffer.isBuffer(writeData)).toBe(true);

        // Cloudinary upload must be called with the same file path
        expect(mockCloudinaryUpload).toHaveBeenCalledWith(writePath, { resource_type: 'image' });
    });

    it('saves the Cloudinary URL onto the thumbnail and sets isGenerating false', async () => {
        const thumbnailDoc: any = {
            _id:         'thumb-001',
            isGenerating: true,
            save:        mockThumbnailSave,
        };
        mockThumbnailCreate.mockResolvedValue(thumbnailDoc);

        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        // Controller should assign these before calling .save()
        expect(thumbnailDoc.image_url).toBe('https://res.cloudinary.com/test/image.png');
        expect(thumbnailDoc.isGenerating).toBe(false);
        expect(mockThumbnailSave).toHaveBeenCalledOnce();
    });

    it('returns 200 with the thumbnail document on success', async () => {
        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({ message: 'Thumbnail generated successfully' }),
        );
        // status() must NOT be called — 200 is the default
        expect(res.status).not.toHaveBeenCalled();
    });

    it('deletes the local image file from disk after uploading to Cloudinary', async () => {
        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        // fs.unlinkSync must be called with the same path that was written
        expect(mockFsUnlinkSync).toHaveBeenCalledOnce();
        const writePath  = mockFsWriteFileSync.mock.calls[0][0];
        const unlinkPath = mockFsUnlinkSync.mock.calls[0][0];
        expect(unlinkPath).toBe(writePath);
    });

    it('builds the prompt with color_scheme when provided', async () => {
        const req: any = {
            body: { ...baseBody, color_scheme: 'neon' },
            session: { userId: 'user-123' },
        };
        const res = mockRes();

        await generateThumbnail(req, res);

        const prompt = mockGenerateContent.mock.calls[0][0].contents[0] as string;
        // The neon color scheme description should appear in the prompt
        expect(prompt).toContain('neon');
    });

    it('builds the prompt with user_prompt when provided', async () => {
        const req: any = {
            body: { ...baseBody, prompt: 'Show a rocket ship launching' },
            session: { userId: 'user-123' },
        };
        const res = mockRes();

        await generateThumbnail(req, res);

        const prompt = mockGenerateContent.mock.calls[0][0].contents[0] as string;
        expect(prompt).toContain('Show a rocket ship launching');
    });

    // ── Buffer format variants ────────────────────────────────────────────────
    // The controller has special handling for 5 different data formats that the
    // AI API might return. Each variant must produce a valid Buffer.

    it('handles AI response data as a Buffer directly', async () => {
        mockGenerateContent.mockResolvedValue(
            makeAIResponse(Buffer.from('raw-buffer-bytes')),
        );

        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        expect(mockFsWriteFileSync).toHaveBeenCalledOnce();
        expect(Buffer.isBuffer(mockFsWriteFileSync.mock.calls[0][1])).toBe(true);
    });

    it('handles AI response data as a Uint8Array', async () => {
        mockGenerateContent.mockResolvedValue(
            makeAIResponse(new Uint8Array([10, 20, 30, 40])),
        );

        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        expect(mockFsWriteFileSync).toHaveBeenCalledOnce();
        expect(Buffer.isBuffer(mockFsWriteFileSync.mock.calls[0][1])).toBe(true);
    });

    // ── Error paths ───────────────────────────────────────────────────────────

    it('returns 500 when the AI returns a response with no parts', async () => {
        mockGenerateContent.mockResolvedValue({ candidates: [{ content: { parts: null } }] });

        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({ message: 'Unexpected response' }),
        );
    });

    it('returns 500 when the AI call throws an error', async () => {
        mockGenerateContent.mockRejectedValue(new Error('AI quota exceeded'));

        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ message: 'AI quota exceeded' });
    });

    it('returns 500 when Cloudinary upload throws an error', async () => {
        mockCloudinaryUpload.mockRejectedValue(new Error('Cloudinary upload failed'));

        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ message: 'Cloudinary upload failed' });
    });

    it('returns 500 when Thumbnail.create throws a DB error', async () => {
        mockThumbnailCreate.mockRejectedValue(new Error('DB write failed'));

        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ message: 'DB write failed' });
    });

    it('does not write to disk or call Cloudinary when AI fails', async () => {
        mockGenerateContent.mockRejectedValue(new Error('AI down'));

        const req: any = { body: baseBody, session: { userId: 'user-123' } };
        const res = mockRes();

        await generateThumbnail(req, res);

        expect(mockFsWriteFileSync).not.toHaveBeenCalled();
        expect(mockCloudinaryUpload).not.toHaveBeenCalled();
    });

});

// ─────────────────────────────────────────────────────────────────────────────
//  deleteThumbnail
// ─────────────────────────────────────────────────────────────────────────────

describe('deleteThumbnail', () => {

    beforeEach(() => {
        vi.clearAllMocks();
        mockThumbnailFindOneAndDelete.mockResolvedValue({ _id: 'thumb-001' });
    });

    it('deletes the thumbnail matching both id and userId', async () => {
        const req: any = {
            params:  { id: 'thumb-001' },
            session: { userId: 'user-123' },
        };
        const res = mockRes();

        await deleteThumbnail(req, res);

        // Must query by BOTH _id AND userId — prevents users deleting each other's thumbnails
        expect(mockThumbnailFindOneAndDelete).toHaveBeenCalledWith({
            _id:    'thumb-001',
            userId: 'user-123',
        });
    });

    it('returns 200 with success message after deletion', async () => {
        const req: any = {
            params:  { id: 'thumb-001' },
            session: { userId: 'user-123' },
        };
        const res = mockRes();

        await deleteThumbnail(req, res);

        expect(res.json).toHaveBeenCalledWith({ message: 'Thumbnail deleted successfully' });
        expect(res.status).not.toHaveBeenCalled();
    });

    it('still returns 200 when thumbnail is not found (findOneAndDelete returns null)', async () => {
        // findOneAndDelete returns null when no document matches — controller should
        // handle this gracefully since the end result (thumbnail gone) is the same
        mockThumbnailFindOneAndDelete.mockResolvedValue(null);

        const req: any = {
            params:  { id: 'nonexistent-id' },
            session: { userId: 'user-123' },
        };
        const res = mockRes();

        await deleteThumbnail(req, res);

        expect(res.json).toHaveBeenCalledWith({ message: 'Thumbnail deleted successfully' });
    });

    it('returns 500 when the DB throws an error', async () => {
        mockThumbnailFindOneAndDelete.mockRejectedValue(new Error('DB connection lost'));

        const req: any = {
            params:  { id: 'thumb-001' },
            session: { userId: 'user-123' },
        };
        const res = mockRes();

        await deleteThumbnail(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ message: 'DB connection lost' });
    });

    it('cannot delete another user\'s thumbnail — query scoped by userId', async () => {
        const req: any = {
            params:  { id: 'thumb-owned-by-other' },
            session: { userId: 'attacker-456' },
        };
        const res = mockRes();

        await deleteThumbnail(req, res);

        // The query must include userId: 'attacker-456', not thumb owner's userId
        // MongoDB will return null — the thumbnail won't be deleted
        expect(mockThumbnailFindOneAndDelete).toHaveBeenCalledWith({
            _id:    'thumb-owned-by-other',
            userId: 'attacker-456',
        });
    });

});