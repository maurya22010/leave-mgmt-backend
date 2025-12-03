import crypto from 'crypto';

function generateTempToken() {
    return crypto.randomBytes(8).toString('hex');
}

export default generateTempToken;
