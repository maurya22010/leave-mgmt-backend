import mongoose from 'mongoose';
import appConfig from './app.js';
import logger from '../utils/logger.js';

const connectDb = async () => {
    try {
        await mongoose.connect(`${appConfig.db.connectionString}`);
        logger.info(`mongodb connected successfully.`);
        console.log(`mongodb connected successfully.`);
    } catch (error) {
        console.log(`error occured while connecting to database.`);
        logger.error(`Database connection =>`);
        logger.error(`${error.message}`);
    }
};
export default connectDb;
