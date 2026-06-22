import { existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __dirname = dirname(fileURLToPath(import.meta.url));

function resolveNativeBinding() {
  const candidates = readdirSync(__dirname, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.node'))
    .map((entry) => entry.name)
    .filter((name) => name.startsWith('module-encryptor'));

  const preferred = candidates.find((name) => name.includes(process.platform) && name.includes(process.arch)) || candidates[0];
  if (!preferred) {
    throw new Error('module-encryptor native addon not found');
  }

  return require(join(__dirname, preferred));
}

const nativeBinding = resolveNativeBinding();
const loadProtectedModuleNative = nativeBinding.loadProtectedPythonModuleNative || nativeBinding.load_protected_python_module_native;

if (typeof loadProtectedModuleNative !== 'function') {
  throw new Error('module-encryptor native addon does not expose loadProtectedModuleNative');
}

export async function loadProtectedPythonModule({
  pyodide,
  encryptedPath,
}) {
  if (!pyodide) {
    throw new Error('pyodide instance is required');
  }

  if (!encryptedPath || !existsSync(encryptedPath)) {
    throw new Error(`encryptedPath is required and must exist, ${encryptedPath}`);
  }

  const result = loadProtectedModuleNative(pyodide, encryptedPath);
  if (result && result.promise) {
    await result.promise;
  }

  if (globalThis.gc) {
    globalThis.gc();
  }
}

const loader = {
  loadProtectedPythonModule,
};

export default loader;