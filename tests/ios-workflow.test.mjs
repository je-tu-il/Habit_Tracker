import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

test('app.json defines HabitFlow iOS and Android identifiers for LiveContainer', () => {
  const appJsonPath = path.join(projectRoot, 'app.json');
  const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
  const { expo } = appJson;

  assert.equal(expo.name, 'HabitFlow');
  assert.equal(expo.slug, 'habitflow');
  assert.equal(expo.version, '1.0.0');
  assert.equal(expo.scheme, 'habittracker');
  assert.equal(expo.icon, './assets/icon.png');
  assert.deepEqual(expo.plugins, ['expo-router', 'expo-status-bar', 'expo-sqlite']);

  assert.equal(expo.ios.bundleIdentifier, 'com.jetuil.habitflow');
  assert.equal(expo.ios.supportsTablet, true);
  assert.equal(expo.ios.config?.usesNonExemptEncryption, false);

  assert.equal(expo.android.package, 'com.jetuil.habitflow');
  assert.ok(expo.android.adaptiveIcon);
  assert.equal(expo.android.predictiveBackGestureEnabled, false);

  const iconPath = path.join(projectRoot, expo.icon);
  assert.equal(fs.existsSync(iconPath), true);
  assert.ok(fs.statSync(iconPath).size > 0);
});

test('patch-jsi-noexcept.js adds noexcept to all 6 JSI move types and is idempotent', () => {
  const patchScript = path.join(projectRoot, 'scripts', 'patch-jsi-noexcept.js');
  assert.equal(fs.existsSync(patchScript), true);

  // Guard against C++17 Podfile override that breaks react-native-reanimated / worklets
  assert.equal(fs.existsSync(path.join(projectRoot, 'scripts', 'patch-podfile-swift.js')), false);
  assert.equal(fs.existsSync(path.join(projectRoot, 'scripts', 'patch-xcode-check.js')), false);

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'habit-jsi-test-'));
  try {
    const jsiDir = path.join(tempRoot, 'node_modules', 'react-native', 'ReactCommon', 'jsi', 'jsi');
    fs.mkdirSync(jsiDir, { recursive: true });
    const jsiPath = path.join(jsiDir, 'jsi.h');

    const sampleHeader = [
      'class PropNameID : public Pointer {',
      '  PropNameID(PropNameID&& other) = default;',
      '  PropNameID& operator=(PropNameID&& other) = default;',
      '};',
      'class Symbol : public Pointer {',
      '  Symbol(Symbol&& other) = default;',
      '  Symbol& operator=(Symbol&& other) = default;',
      '};',
      'class BigInt : public Pointer {',
      '  BigInt(BigInt&& other) = default;',
      '  BigInt& operator=(BigInt&& other) = default;',
      '};',
      'class String : public Pointer {',
      '  String(String&& other) = default;',
      '  String& operator=(String&& other) = default;',
      '};',
      'class Object : public Pointer {',
      '  Object(Object&& other) = default;',
      '  Object& operator=(Object&& other) = default;',
      '};',
      'class WeakObject : public Pointer {',
      '  WeakObject(WeakObject&& other) = default;',
      '  WeakObject& operator=(WeakObject&& other) = default;',
      '};',
    ].join('\n');

    fs.writeFileSync(jsiPath, sampleHeader, 'utf8');

    execFileSync(process.execPath, [patchScript, '--root', tempRoot], { stdio: 'pipe' });
    const firstPass = fs.readFileSync(jsiPath, 'utf8');

    for (const typeName of ['PropNameID', 'Symbol', 'BigInt', 'String', 'Object', 'WeakObject']) {
      assert.match(firstPass, new RegExp(`${typeName}\\(${typeName}&& other\\) noexcept = default;`));
      assert.match(
        firstPass,
        new RegExp(`${typeName}& operator=\\(${typeName}&& other\\) noexcept = default;`)
      );
    }

    // Second pass must be strictly idempotent (no duplicate noexcept)
    execFileSync(process.execPath, [patchScript, '--root', tempRoot], { stdio: 'pipe' });
    const secondPass = fs.readFileSync(jsiPath, 'utf8');
    assert.equal(secondPass, firstPass);
    assert.equal(secondPass.includes('noexcept noexcept'), false);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('.github/workflows/build-ios.yml builds unsigned LiveContainer IPA and publishes release', () => {
  const workflowPath = path.join(projectRoot, '.github', 'workflows', 'build-ios.yml');
  assert.equal(fs.existsSync(workflowPath), true);
  const yaml = fs.readFileSync(workflowPath, 'utf8');

  const requiredSnippets = [
    'runs-on: macos-26',
    'npm ci',
    'npm run typecheck',
    'npm test',
    'expo prebuild --platform ios',
    'node scripts/patch-jsi-noexcept.js',
    'pod install',
    'CODE_SIGNING_ALLOWED=NO',
    'CODE_SIGNING_REQUIRED=NO',
    'CODE_SIGN_IDENTITY=""',
    'PROVISIONING_PROFILE_SPECIFIER=""',
    'Payload',
    'HabitFlow-unsigned.ipa',
    'softprops/action-gh-release@v2',
  ];

  for (const snippet of requiredSnippets) {
    assert.ok(yaml.includes(snippet), `Missing expected workflow snippet: ${snippet}`);
  }
});
