import { Request, Response } from 'express';
import User from '../models/User.js';
import bcrypt from 'bcrypt';

// Controllers for User Registration

export const registerUser = async (req: Request, res: Response) => {

    try {

        const { name, email, password } = req.body;

        // Find user by email

        const user = await User.findOne({ email });

        if (user) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Encrypt the password 
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({
            name,
            email,
            password: hashedPassword,
        });

        await newUser.save();

        // Setting User Data in Session
        req.session.isLoggedIn = true;
        req.session.userId = newUser._id;
        
        return res.json({ message: 'User registered successfully',
            user : {
                _id: newUser._id,
                name: newUser.name,
                email: newUser.email,
            }
         });
        
    } catch (error: any) {
        console.error('Error in registerUser:', error);
        res.status(500).json({ message: error.message });
        
    }

}

// Controllers for User Login

export const loginUser = async (req: Request, res: Response) => {

    try {

        const { email, password } = req.body;

        // Find user by email

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(400).json({ message: 'User does not exist' });
        }

        const isPasswordCorrect = await bcrypt.compare(password, user.password);

        if (!isPasswordCorrect) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Setting User Data in Session
        req.session.isLoggedIn = true;
        req.session.userId = user._id;
        
        return res.json({ message: 'User logged in successfully',
            user : {
                _id: user._id,
                name: user.name,
                email: user.email,
            }
         });
        



        
    } catch (error : any) {
        console.error('Error in loginUser:', error);
        res.status(500).json({ message: error.message });
        
    }
}


// Controller for User Logout

export const logoutUser = (req: Request, res: Response) => {
    req.session.destroy((error: any) => {
        if (error) {
            console.error('Error in logoutUser:', error);
            return res.status(500).json({ message: 'Failed to logout' });
        }
        res.json({ message: 'User logged out successfully' });
    });
}

// Controller for User Verification

export const verifyUser = async (req: Request, res: Response) => {
    try {
        const { userId } = req.session;

        const user = await User.findById(userId).select('-password');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        return res.json({ user });
        
    } catch (error: any) {
        console.error('Error in verifyUser:', error);
        res.status(500).json({ message: error.message });
    }
}