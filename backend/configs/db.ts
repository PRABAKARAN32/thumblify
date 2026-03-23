import mongoose from 'mongoose';

const connectDB = async () => {
    try {
        mongoose.connection.on('connected', () => console.log('MongoDB connected'));
        await mongoose.connect(process.env.MONGODB_URI as string);
    } catch (err) {
        console.error('Error connecting to MongoDB:', err);
        // Propagate the error so server startup can stop cleanly.
        throw err;
    }
}

export default connectDB;