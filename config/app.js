import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const appConfig = {
    name: process.env.APP_NAME,
    port: process.env.PORT,
    uploadPath: process.env.UPLOAD_PATH,
    fileMaxSize: process.env.FILE_MAX_SIZE,
    frontendUrl: process.env.FRONTEND_URL,
    db: {
        connectionString: process.env.DB_CONNECTION_STRING,
    },
    redis: {
        url: process.env.REDIS_URL,
        port: process.env.REDIS_PORT,
    },
    mail: {
        email: process.env.MAILER_EMAIL,
        password: process.env.MAILER_PASSCODE,
    },
    jwt: {
        secret: process.env.JWT_SECRET,
        expire: process.env.JWT_EXPIRE,
    },
};

export default appConfig;
