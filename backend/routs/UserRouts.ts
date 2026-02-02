import express from 'express';
import { getThumbnailbyId, getUsersThumbnails } from '../controllers/UserController.js';
import protect from '../middlewares/auth.js';

const UserRouts = express.Router();

// ✅ IMPORTANT: Put the route WITHOUT parameters FIRST
UserRouts.get('/thumbnails', protect, getUsersThumbnails);      // All thumbnails
UserRouts.get('/thumbnails/:id', protect, getThumbnailbyId);    // Single thumbnail

export default UserRouts;