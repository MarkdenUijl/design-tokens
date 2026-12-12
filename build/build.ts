import { buildAll } from './run.ts';

const { tokenCount } = await buildAll();
console.log(`Built ${tokenCount} tokens into dist/ and the preview into dist/site/.`);
