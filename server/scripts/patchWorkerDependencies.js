import fs from 'node:fs/promises';
import path from 'node:path';

const packagePath = path.resolve('node_modules/iconv-lite/package.json');

try {
  const packageJson = JSON.parse(await fs.readFile(packagePath, 'utf8'));
  const browser = packageJson.browser;
  if (browser && typeof browser === 'object') {
    delete browser['./lib/extend-node'];
    delete browser['./lib/streams'];
    if (Object.keys(browser).length === 0) delete packageJson.browser;
    await fs.writeFile(packagePath, `${JSON.stringify(packageJson, null, 2)}\n`);
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  console.warn('iconv-lite is not installed; skipping the Workers compatibility patch.');
}
