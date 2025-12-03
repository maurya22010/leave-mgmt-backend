import fs from 'fs';
import logger from './logger.js';

const deleteFile = (filePath) => {
    fs.unlink(filePath, (err) => {
        if (err) {
            return logger.error(`deleteFile error: ${err.message}`);
        } else {
            return logger.info(`File deleted successfully: ${filePath}`);
        }
    });
};

export default deleteFile;