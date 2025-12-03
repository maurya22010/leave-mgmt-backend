import { createClient } from 'redis';
import appConfig from './app.js';
import logger from '../utils/logger.js';

export const redisClient = createClient({
    url: `${`redis://${appConfig.redis.url}:${appConfig.redis.port}`}`,
});

redisClient.on('error', (err) => {
    logger.error(`Redis Client Error: ${err.message}`);
});

const connectRedis = async () => {
    try {
        await redisClient.connect();
        console.log(`redis connected.`);
        logger.info(`redis connected.`);
    } catch (error) {
        logger.error(`redis connection =>`);
        logger.error(`${error.message}`);
    }
};

export default connectRedis;
