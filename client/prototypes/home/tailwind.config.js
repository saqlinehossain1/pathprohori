import app from '../../tailwind.config.js';

export default { ...app, content: { relative: true, files: ['../../src/**/*.{js,jsx}', './*.{jsx,html}'] } };
