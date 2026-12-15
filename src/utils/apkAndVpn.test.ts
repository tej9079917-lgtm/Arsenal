import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHostsBlocklist,
  buildOpenVpnConfig,
  buildWireGuardConfig,
  calculateSubnet,
  generateWireGuardKeyPair,
} from './vpnNetwork';
import { buildAdbCommand, buildSampleApkBytes, inspectApkBytes } from './apkInspector';
import {
  buildGitReleaseCommands,
  bumpSemver,
  computeTextHashes,
  decryptAesGcm,
  encryptAesGcm,
  generateSecurePassword,
} from './swissTools';

test('vpn network builds valid WireGuard/OpenVPN profiles and calculates IPv4 subnets', () => {
  const keys = generateWireGuardKeyPair();
  assert.equal(keys.privateKey.length, 44);
  assert.equal(keys.publicKey.length, 44);

  const wg = buildWireGuardConfig({
    name: 'Zurich Core',
    privateKey: keys.privateKey,
    publicKey: keys.publicKey,
    presharedKey: keys.presharedKey,
    address: '10.64.0.2/32',
    dns: '94.140.14.14',
    mtu: 1420,
    endpoint: 'ch-zrh-wg-01.example.net:51820',
    allowedIps: '0.0.0.0/0, ::/0',
    persistentKeepalive: 25,
    killSwitch: true,
  });
  assert.ok(wg.includes('[Interface]'));
  assert.ok(wg.includes('PostUp = iptables'));
  assert.ok(wg.includes('AllowedIPs = 0.0.0.0/0, ::/0'));

  const ovpn = buildOpenVpnConfig({
    name: 'Zurich Core',
    privateKey: keys.privateKey,
    publicKey: keys.publicKey,
    presharedKey: keys.presharedKey,
    address: '10.64.0.2/32',
    dns: '1.1.1.1',
    mtu: 1420,
    endpoint: 'ch-zrh.example.net:1194',
    allowedIps: '0.0.0.0/0',
    persistentKeepalive: 25,
    killSwitch: false,
  });
  assert.ok(ovpn.includes('cipher AES-256-GCM'));

  const sub = calculateSubnet('192.168.10.42/24');
  assert.equal(sub.valid, true);
  assert.equal(sub.networkAddress, '192.168.10.0');
  assert.equal(sub.broadcastAddress, '192.168.10.255');
  assert.equal(sub.usableHosts, 254);

  const badSub = calculateSubnet('999.1.1.1/24');
  assert.equal(badSub.valid, false);

  const hosts = buildHostsBlocklist({ ads: true, malware: false, telemetry: true, miners: false });
  assert.ok(hosts.includes('0.0.0.0 doubleclick.net'));
  assert.ok(hosts.includes('0.0.0.0 telemetry.microsoft.com'));
});

test('apk inspector parses real ZIP central directory, ABIs, manifest, and SHA-256', async () => {
  const sample = buildSampleApkBytes();
  const report = await inspectApkBytes(sample.bytes, sample.name);
  assert.equal(report.hasManifest, true);
  assert.ok(report.dexFiles.includes('classes.dex'));
  assert.ok(report.abis.includes('arm64-v8a'));
  assert.ok(report.signatureFiles.includes('META-INF/ARSENAL.RSA'));
  assert.equal(report.sha256.length, 64);

  assert.ok(buildAdbCommand('debloat', 'com.vendor.bloat').includes('pm uninstall -k --user 0'));
});

test('swiss crypto tools encrypt/decrypt AES-256-GCM, compute hashes, and bump semver', async () => {
  const cipher = await encryptAesGcm('Arsenal Secret Payload', 'strong-passphrase-2026');
  assert.ok(cipher.startsWith('ARSENAL-AES256:'));
  const plain = await decryptAesGcm(cipher, 'strong-passphrase-2026');
  assert.equal(plain, 'Arsenal Secret Payload');

  await assert.rejects(() => decryptAesGcm(cipher, 'wrong-passphrase'));

  const pw = generateSecurePassword({
    length: 20,
    uppercase: true,
    lowercase: true,
    numbers: true,
    symbols: true,
  });
  assert.equal(pw.password.length, 20);
  assert.ok(pw.entropyBits > 100);

  const hashes = await computeTextHashes('arsenal');
  assert.equal(hashes.sha256.length, 64);
  assert.equal(hashes.sha512.length, 128);

  assert.equal(bumpSemver('v1.0.0', 'minor'), 'v1.1.0');
  assert.equal(bumpSemver('v1.2.3', 'major'), 'v2.0.0');
  assert.ok(buildGitReleaseCommands('alice/arsenal', 'v1.1.0', 'Windows + Android').includes('git tag -a v1.1.0'));
});
