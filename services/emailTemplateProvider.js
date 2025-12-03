import fs from 'fs';
import ejs from 'ejs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const renderEmailTemplate = (fileName, data = {}) => {
    const templatePath = path.join(
        __dirname,
        `../email-templates/${fileName}.ejs`
    );
    const template = fs.readFileSync(templatePath, 'utf-8');
    return ejs.render(template, data);
};

export default renderEmailTemplate;
