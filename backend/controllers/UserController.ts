import { Request, Response } from 'express';
import Thumbnail from '../models/Thumbnail.js';

// Define params type
interface ThumbnailParams {
    id: string;
}

// Controller to get All User Thumbnails
export const getUsersThumbnails = async (req: Request, res: Response) => {
    try {
        const { userId } = req.session;

        const thumbnails = await Thumbnail.find({ userId }).sort({ createdAt: -1 });

        res.json({ thumbnails });
        
    } catch (error: any) {
        console.log(error);
        res.status(500).json({ message: error.message });
    }
}

// Controller to get Single Thumbnail of a User
export const getThumbnailbyId = async (
    req: Request<ThumbnailParams>,  // ✅ Type the params
    res: Response
) => {
    try {
        const { userId } = req.session;
        const { id } = req.params;
        
        // ✅ Validate
        if (!id || id === 'undefined') {
            return res.status(400).json({ message: 'Invalid thumbnail ID' });
        }

        // ✅ Validate ObjectId format
        if (!/^[0-9a-fA-F]{24}$/.test(id)) {
            return res.status(400).json({ message: 'Invalid thumbnail ID format' });
        }
        
        const thumbnail = await Thumbnail.findOne({ userId, _id: id });
        
        // ✅ Check if thumbnail exists
        if (!thumbnail) {
            return res.status(404).json({ message: 'Thumbnail not found' });
        }
        
        res.json({ thumbnail });
        
    } catch (error: any) {
        console.log(error);
        res.status(500).json({ message: error.message });
    }
}