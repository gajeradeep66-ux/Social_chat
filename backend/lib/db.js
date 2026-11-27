import mongoose from 'mongoose'
import {ENV} from './env.js'
import dns from 'dns'

if (!process.env.VERCEL) {
    try {
        dns.setServers(['8.8.8.8', '1.1.1.1']);
    } catch (e) {
        console.warn('Could not set custom DNS servers:', e.message);
    }
}

let connectionPromise = null;

export const connectDB = async () => {
    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    if (connectionPromise) {
        return connectionPromise;
    }

    const { MONGO_URI } = ENV;
    if (!MONGO_URI) {
        const err = new Error('MONGO_URI is not set');
        if (process.env.VERCEL) throw err;
        console.error('Error connection to mongoDB', err);
        process.exit(1);
    }

    connectionPromise = mongoose
        .connect(MONGO_URI, {
            serverSelectionTimeoutMS: 8000,
            socketTimeoutMS: 45000,
        })
        .then((conn) => {
            console.log('MongoDB Connected', conn.connection.host);
            return conn;
        })
        .catch((error) => {
            connectionPromise = null;
            console.error('Error connection to mongoDB', error);
            if (process.env.VERCEL) {
                throw error;
            }
            process.exit(1);
        });

    return connectionPromise;
}