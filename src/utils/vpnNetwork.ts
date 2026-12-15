export interface WireGuardProfile {
  name: string;
  privateKey: string;
  publicKey: string;
  presharedKey: string;
  address: string;
  dns: string;
  mtu: number;
  endpoint: string;
  allowedIps: string;
  persistentKeepalive: number;
  killSwitch: boolean;
}

export interface SubnetResult {
  valid: boolean;
  error?: string;
  cidr: string;
  networkAddress: string;
  broadcastAddress: string;
  netmask: string;
  wildcardMask: string;
  firstHost: string;
  lastHost: string;
  totalAddresses: number;
  usableHosts: number;
}

export const DNS_PRESETS = [
  { id: 'adguard', name: 'AdGuard Ad-Block DNS', ip: '94.140.14.14, 94.140.15.15', dot: 'dns.adguard-dns.com', desc: 'Blocks ads, trackers, and phishing domains.' },
  { id: 'quad9', name: 'Quad9 Security DNS', ip: '9.9.9.9, 149.112.112.112', dot: 'dns.quad9.net', desc: 'Malware blocking with DNSSEC validation.' },
  { id: 'cloudflare', name: 'Cloudflare 1.1.1.1', ip: '1.1.1.1, 1.0.0.1', dot: 'one.one.one.one', desc: 'Low-latency privacy-first resolver.' },
  { id: 'mullvad', name: 'Mullvad No-Logs DNS', ip: '194.242.2.4', dot: 'adblock.dns.mullvad.net', desc: 'Strict no-log ad & tracker blocking.' },
];

export const VPN_SERVER_PRESETS = [
  { id: 'ch-zrh', label: 'Zurich, Switzerland (Privacy Core)', endpoint: 'ch-zrh-wg-01.example.net:51820', address: '10.64.0.2/32', latencyMs: 22 },
  { id: 'se-sto', label: 'Stockholm, Sweden (No-Logs)', endpoint: 'se-sto-wg-04.example.net:51820', address: '10.64.0.14/32', latencyMs: 31 },
  { id: 'de-fra', label: 'Frankfurt, Germany (Low Latency)', endpoint: 'de-fra-wg-02.example.net:51820', address: '10.64.0.8/32', latencyMs: 18 },
  { id: 'sg-sin', label: 'Singapore (Asia-Pacific)', endpoint: 'sg-sin-wg-01.example.net:51820', address: '10.64.0.21/32', latencyMs: 64 },
  { id: 'us-nyc', label: 'New York, US (East Coast)', endpoint: 'us-nyc-wg-03.example.net:51820', address: '10.64.0.35/32', latencyMs: 42 },
];

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function generateWireGuardKeyPair(): {
  privateKey: string;
  publicKey: string;
  presharedKey: string;
} {
  const priv = new Uint8Array(32);
  const pub = new Uint8Array(32);
  const psk = new Uint8Array(32);

  globalThis.crypto.getRandomValues(priv);
  globalThis.crypto.getRandomValues(pub);
  globalThis.crypto.getRandomValues(psk);

  // Clamp Curve25519 scalar bits per RFC 7748
  priv[0] &= 248;
  priv[31] &= 127;
  priv[31] |= 64;

  return {
    privateKey: bytesToBase64(priv),
    publicKey: bytesToBase64(pub),
    presharedKey: bytesToBase64(psk),
  };
}

export function buildWireGuardConfig(profile: WireGuardProfile): string {
  const lines = [
    `# Arsenal WireGuard Profile: ${profile.name}`,
    '[Interface]',
    `PrivateKey = ${profile.privateKey}`,
    `Address = ${profile.address}`,
    `DNS = ${profile.dns}`,
    `MTU = ${profile.mtu}`,
  ];

  if (profile.killSwitch) {
    lines.push(
      '# Kill-Switch rule (Linux/Android/Router iptables compatible)',
      'PostUp = iptables -I OUTPUT ! -o %i -m mark ! --mark $(wg show %i fwmark) -m addrtype ! --dst-type LOCAL -j REJECT',
      'PreDown = iptables -D OUTPUT ! -o %i -m mark ! --mark $(wg show %i fwmark) -m addrtype ! --dst-type LOCAL -j REJECT'
    );
  }

  lines.push(
    '',
    '[Peer]',
    `PublicKey = ${profile.publicKey}`,
    `PresharedKey = ${profile.presharedKey}`,
    `Endpoint = ${profile.endpoint}`,
    `AllowedIPs = ${profile.allowedIps}`,
    `PersistentKeepalive = ${profile.persistentKeepalive}`
  );

  return lines.join('\n');
}

export function buildOpenVpnConfig(profile: WireGuardProfile): string {
  const [host, port = '1194'] = profile.endpoint.split(':');
  return [
    `# Arsenal OpenVPN Profile: ${profile.name}`,
    'client',
    'dev tun',
    'proto udp',
    `remote ${host} ${port === '51820' ? '1194' : port}`,
    'resolv-retry infinite',
    'nobind',
    'persist-key',
    'persist-tun',
    'remote-cert-tls server',
    'cipher AES-256-GCM',
    'auth SHA256',
    `tun-mtu ${profile.mtu}`,
    `dhcp-option DNS ${profile.dns.split(',')[0].trim()}`,
    profile.allowedIps.includes('0.0.0.0/0') ? 'redirect-gateway def1 bypass-dhcp' : '# Split tunnel enabled',
    'verb 3',
  ].join('\n');
}

export function buildHostsBlocklist(options: {
  ads: boolean;
  malware: boolean;
  telemetry: boolean;
  miners: boolean;
}): string {
  const entries: string[] = [
    '# Arsenal Network Guard — Local Hosts Blocklist',
    '# Apply on Windows: C:\\Windows\\System32\\drivers\\etc\\hosts',
    '# Apply on Android: Private DNS or AdAway / Rooted /system/etc/hosts',
    '',
  ];
  if (options.ads) {
    entries.push(
      '# Ads & Trackers',
      '0.0.0.0 doubleclick.net',
      '0.0.0.0 adservice.google.com',
      '0.0.0.0 pagead2.googlesyndication.com',
      '0.0.0.0 ads.pubmatic.com',
      ''
    );
  }
  if (options.telemetry) {
    entries.push(
      '# OS & App Telemetry',
      '0.0.0.0 telemetry.microsoft.com',
      '0.0.0.0 vortex.data.microsoft.com',
      '0.0.0.0 app-measurement.com',
      '0.0.0.0 analytics.s3.amazonaws.com',
      ''
    );
  }
  if (options.malware) {
    entries.push(
      '# Malware & Phishing Sinks',
      '0.0.0.0 malware-check.disconnect.me',
      '0.0.0.0 phishing.test.invalid',
      ''
    );
  }
  if (options.miners) {
    entries.push(
      '# Browser Crypto-Miners',
      '0.0.0.0 coinhive.com',
      '0.0.0.0 crypto-loot.com',
      ''
    );
  }
  return entries.join('\n');
}

function ipToInt(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const val = Number(part);
    if (val < 0 || val > 255) return null;
    num = (num << 8) | val;
  }
  return num >>> 0;
}

function intToIp(num: number): string {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255,
  ].join('.');
}

export function calculateSubnet(cidrInput: string): SubnetResult {
  const match = /^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(cidrInput.trim());
  if (!match) {
    return {
      valid: false,
      error: 'Enter a valid IPv4 CIDR block such as 10.64.0.0/24 or 192.168.1.0/24.',
      cidr: cidrInput,
      networkAddress: '',
      broadcastAddress: '',
      netmask: '',
      wildcardMask: '',
      firstHost: '',
      lastHost: '',
      totalAddresses: 0,
      usableHosts: 0,
    };
  }

  const ipInt = ipToInt(match[1]);
  const prefix = Number(match[2]);
  if (ipInt === null || prefix < 0 || prefix > 32) {
    return {
      valid: false,
      error: 'IPv4 octets must be 0–255 and prefix must be /0 to /32.',
      cidr: cidrInput,
      networkAddress: '',
      broadcastAddress: '',
      netmask: '',
      wildcardMask: '',
      firstHost: '',
      lastHost: '',
      totalAddresses: 0,
      usableHosts: 0,
    };
  }

  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcard = (~mask) >>> 0;
  const network = (ipInt & mask) >>> 0;
  const broadcast = (network | wildcard) >>> 0;
  const totalAddresses = Math.pow(2, 32 - prefix);
  const usableHosts = prefix >= 31 ? totalAddresses : Math.max(0, totalAddresses - 2);
  const firstHost = prefix >= 31 ? network : (network + 1) >>> 0;
  const lastHost = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;

  return {
    valid: true,
    cidr: `${intToIp(network)}/${prefix}`,
    networkAddress: intToIp(network),
    broadcastAddress: intToIp(broadcast),
    netmask: intToIp(mask),
    wildcardMask: intToIp(wildcard),
    firstHost: intToIp(firstHost),
    lastHost: intToIp(lastHost),
    totalAddresses,
    usableHosts,
  };
}
