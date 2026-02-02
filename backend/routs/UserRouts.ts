import express from 'express';
import { getThumbnailbyId, getUsersThumbnails } from '../controllers/UserController.js';
import protect from '../middlewares/auth.js';


const UserRouts = express.Router();

UserRouts.get('/thumbnail', protect, getUsersThumbnails);
UserRouts.get('/thumbnail/:id', protect, getThumbnailbyId);

export default UserRouts;