'use strict';

const fs = require('fs');
const path = require('path');

const JSI_TYPES = ['PropNameID', 'Symbol', 'BigInt', 'String', 'Object', 'WeakObject'];

function patchJsiContent(content) {
  let updated = content;
  let modified = false;

  for (const typeName of JSI_TYPES) {
    const ctorRegex = new RegExp(
      `(${typeName}\\s*\\(\\s*${typeName}\\s*&&\\s*\\w+\\s*\\))(?!\\s*noexcept)(\\s*=\\s*default\\s*;)`,
      'g'
    );
    if (ctorRegex.test(updated)) {
      updated = updated.replace(ctorRegex, '$1 noexcept$2');
      modified = true;
    }

    const assignRegex = new RegExp(
      `(${typeName}\\s*&\\s*operator=\\s*\\(\\s*${typeName}\\s*&&\\s*\\w+\\s*\\))(?!\\s*noexcept)(\\s*=\\s*default\\s*;)`,
      'g'
    );
    if (assignRegex.test(updated)) {
      updated = updated.replace(assignRegex, '$1 noexcept$2');
      modified = true;
    }
  }

  return { content: updated, modified };
}

function patchJsiFile(filePath, baseDir = path.join(__dirname, '..')) {
  if (!fs.existsSync(filePath)) return false;
  try {
    const original = fs.readFileSync(filePath, 'utf8');
    const { content, modified } = patchJsiContent(original);
    const relPath = path.relative(baseDir, filePath);

    if (modified) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`Patched jsi.h with noexcept move semantics: ${relPath}`);
    } else {
      console.log(`jsi.h already up to date: ${relPath}`);
    }
    return true;
  } catch (err) {
    console.error(`Error processing ${filePath}:`, err.message);
    return false;
  }
}

function findAndPatchJsiHeaders(rootDir, baseDir = path.join(__dirname, '..')) {
  if (!fs.existsSync(rootDir)) return 0;
  let patchedCount = 0;
  const entries = fs.readdirSync(rootDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(rootDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '.git' || entry.name === '.build' || entry.name === '.DerivedData') {
        continue;
      }
      patchedCount += findAndPatchJsiHeaders(fullPath, baseDir);
    } else if (entry.name === 'jsi.h') {
      if (patchJsiFile(fullPath, baseDir)) {
        patchedCount += 1;
      }
    }
  }
  return patchedCount;
}

function run(baseDir = path.join(__dirname, '..')) {
  const candidatePaths = [
    path.join(baseDir, 'node_modules', 'react-native', 'ReactCommon', 'jsi', 'jsi', 'jsi.h'),
    path.join(baseDir, 'ios', 'Pods', 'Headers', 'Public', 'React-jsi', 'jsi', 'jsi.h'),
    path.join(baseDir, 'ios', 'Pods', 'Headers', 'Private', 'React-jsi', 'jsi', 'jsi.h'),
    path.join(baseDir, 'ios', 'Pods', 'React-jsi', 'jsi', 'jsi.h'),
  ];

  for (const candidate of candidatePaths) {
    patchJsiFile(candidate, baseDir);
    try {
      if (fs.existsSync(candidate)) {
        const real = fs.realpathSync(candidate);
        if (real !== candidate) {
          patchJsiFile(real, baseDir);
        }
      }
    } catch {
      // Ignore unresolvable symlinks
    }
  }

  const searchDirs = [
    path.join(baseDir, 'node_modules', 'react-native'),
    path.join(baseDir, 'ios', 'Pods'),
  ];

  for (const dir of searchDirs) {
    findAndPatchJsiHeaders(dir, baseDir);
  }
}

if (require.main === module) {
  const rootArgIndex = process.argv.indexOf('--root');
  const baseDir =
    rootArgIndex !== -1 && process.argv[rootArgIndex + 1]
      ? path.resolve(process.argv[rootArgIndex + 1])
      : path.join(__dirname, '..');
  run(baseDir);
}

module.exports = {
  JSI_TYPES,
  patchJsiContent,
  patchJsiFile,
  findAndPatchJsiHeaders,
  run,
};
