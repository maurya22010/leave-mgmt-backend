import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import appConfig from '../config/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '..', `${appConfig.uploadPath}/users`);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const imageName = `${Date.now()}-${file.originalname}`;
        cb(null, imageName);
    },
});

const imageUpload = multer({ storage });
export default imageUpload;
