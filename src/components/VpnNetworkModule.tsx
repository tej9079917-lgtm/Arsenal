import React, { useMemo, useState } from 'react';
import {
  Shield,
  KeyRound,
  Download,
  Copy,
  Check,
  Globe,
  Network,
  RefreshCw,
} from 'lucide-react';
import {
  buildHostsBlocklist,
  buildOpenVpnConfig,
  buildWireGuardConfig,
  calculateSubnet,
  DNS_PRESETS,
  generateWireGuardKeyPair,
  VPN_SERVER_PRESETS,
  type WireGuardProfile,
} from '../utils/vpnNetwork';
import { buildDeterministicMatrixSvg } from '../utils/swissTools';
import { triggerBlobDownload } from '../utils/pdfEngine';

export const VpnNetworkModule: React.FC = () => {
  const [subTab, setSubTab] = useState<'vpn' | 'dns' | 'subnet'>('vpn');
  const [protocol, setProtocol] = useState<'wireguard' | 'openvpn'>('wireguard');
  const [profile, setProfile] = useState<WireGuardProfile>(() => {
    const keys = generateWireGuardKeyPair();
    return {
      name: 'Arsenal-Zurich-WG',
      privateKey: keys.privateKey,
      publicKey: keys.publicKey,
      presharedKey: keys.presharedKey,
      address: VPN_SERVER_PRESETS[0].address,
      dns: DNS_PRESETS[0].ip,
      mtu: 1420,
      endpoint: VPN_SERVER_PRESETS[0].endpoint,
      allowedIps: '0.0.0.0/0, ::/0',
      persistentKeepalive: 25,
      killSwitch: true,
    };
  });
  const [copiedKey, setCopiedKey] = useState('');

  // DNS / Hosts blocklist toggles
  const [blockOpts, setBlockOpts] = useState({
    ads: true,
    malware: true,
    telemetry: true,
    miners: true,
  });

  // Subnet calculator state
  const [cidrInput, setCidrInput] = useState('10.64.0.0/24');
  const subnet = useMemo(() => calculateSubnet(cidrInput), [cidrInput]);

  const configText = useMemo(
    () => (protocol === 'wireguard' ? buildWireGuardConfig(profile) : buildOpenVpnConfig(profile)),
    [protocol, profile]
  );

  const hostsText = useMemo(() => buildHostsBlocklist(blockOpts), [blockOpts]);

  const matrixDataUrl = useMemo(() => {
    const svg = buildDeterministicMatrixSvg(configText);
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }, [configText]);

  const handleRegenerateKeys = () => {
    const keys = generateWireGuardKeyPair();
    setProfile((prev) => ({
      ...prev,
      privateKey: keys.privateKey,
      publicKey: keys.publicKey,
      presharedKey: keys.presharedKey,
    }));
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(id);
      setTimeout(() => setCopiedKey(''), 1500);
    } catch {
      setCopiedKey('');
    }
  };

  const netConn =
    typeof navigator !== 'undefined'
      ? (navigator as unknown as {
          connection?: { effectiveType?: string; downlink?: number; rtt?: number };
        }).connection
      : undefined;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            WireGuard & OpenVPN Profile Builder · Private DNS Guard · IPv4 Subnet Lab
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 mt-1">
            VPN & Network Guard
          </h1>
        </div>

        <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-900 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: 'vpn', label: 'VPN Tunnel Builder', icon: Shield },
              { id: 'dns', label: 'DNS & Ad-Block', icon: Globe },
              { id: 'subnet', label: 'Subnet & Diagnostics', icon: Network },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                  subTab === tab.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {subTab === 'vpn' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Configuration Panel */}
          <div className="lg:col-span-7 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-900 rounded-lg">
                {(['wireguard', 'openvpn'] as const).map((proto) => (
                  <button
                    key={proto}
                    type="button"
                    onClick={() => setProtocol(proto)}
                    className={`px-3 py-1.5 min-h-[34px] rounded-md text-xs font-semibold ${
                      protocol === proto
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {proto === 'wireguard' ? 'WireGuard (.conf)' : 'OpenVPN (.ovpn)'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleRegenerateKeys}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Generate Keypair
              </button>
            </div>

            {/* Server Presets */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Gateway Region Template
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {VPN_SERVER_PRESETS.map((srv) => (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() =>
                      setProfile((prev) => ({
                        ...prev,
                        name: `Arsenal-${srv.id.toUpperCase()}`,
                        endpoint: srv.endpoint,
                        address: srv.address,
                      }))
                    }
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      profile.endpoint === srv.endpoint
                        ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900'
                    }`}
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {srv.label}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                      {srv.endpoint} · ~{srv.latencyMs}ms
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Tunnel Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Profile Name
                </label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Server Endpoint (host:port)
                </label>
                <input
                  type="text"
                  value={profile.endpoint}
                  onChange={(e) => setProfile((p) => ({ ...p, endpoint: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Encrypted DNS Resolver
                </label>
                <select
                  aria-label="Encrypted DNS resolver"
                  value={profile.dns}
                  onChange={(e) => setProfile((p) => ({ ...p, dns: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                >
                  {DNS_PRESETS.map((d) => (
                    <option key={d.id} value={d.ip}>
                      {d.name} ({d.ip.split(',')[0]})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Routing Mode (AllowedIPs)
                </label>
                <select
                  aria-label="VPN routing mode"
                  value={profile.allowedIps}
                  onChange={(e) => setProfile((p) => ({ ...p, allowedIps: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs"
                >
                  <option value="0.0.0.0/0, ::/0">Full Tunnel (All IPv4 & IPv6)</option>
                  <option value="0.0.0.0/0">IPv4 Full Tunnel Only</option>
                  <option value="10.0.0.0/8, 192.168.0.0/16">Split Tunnel (Private LAN Only)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={profile.killSwitch}
                  onChange={(e) => setProfile((p) => ({ ...p, killSwitch: e.target.checked }))}
                  className="w-4 h-4 accent-blue-600"
                />
                Enable Strict Kill-Switch Rules
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                MTU: <strong className="font-mono">{profile.mtu}</strong>
                <input
                  type="range"
                  min={1280}
                  max={1420}
                  step={10}
                  value={profile.mtu}
                  onChange={(e) => setProfile((p) => ({ ...p, mtu: Number(e.target.value) }))}
                  className="w-28 accent-blue-600"
                />
              </label>
            </div>
          </div>

          {/* Right Live Config Output & Import Actions */}
          <div className="lg:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ready-to-Import Tunnel Profile
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyText('vpn-conf', configText)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-blue-600"
                >
                  {copiedKey === 'vpn-conf' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedKey === 'vpn-conf' ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerBlobDownload(
                      configText,
                      `${profile.name.toLowerCase().replace(/\s+/g, '-')}.${
                        protocol === 'wireguard' ? 'conf' : 'ovpn'
                      }`,
                      'text/plain;charset=utf-8'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export .{protocol === 'wireguard' ? 'conf' : 'ovpn'}
                </button>
              </div>
            </div>

            <pre className="p-3.5 rounded-lg bg-slate-950 text-slate-200 font-mono text-[11px] leading-5 overflow-x-auto whitespace-pre-wrap break-all max-h-[260px]">
              {configText}
            </pre>

            <div className="flex items-center gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <img
                src={matrixDataUrl}
                alt="VPN Profile Matrix Preview"
                className="w-20 h-20 rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1 shrink-0"
              />
              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Import into WireGuard (Android & Windows)
                </p>
                <p>
                  Export the <code className="font-mono">.conf</code> file and import directly inside
                  the official WireGuard Android APK or Windows client for zero-log encrypted
                  tunneling.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'dns' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Android Private DNS (DNS-over-TLS)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paste any hostname below into Android Settings → Network & Internet → Private DNS for
              system-wide encrypted ad & tracker blocking without battery drain.
            </p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {DNS_PRESETS.map((dns) => (
                <div key={dns.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {dns.name}
                    </p>
                    <p className="text-xs font-mono text-blue-600 dark:text-blue-400">{dns.dot}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{dns.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(dns.id, dns.dot)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium shrink-0"
                  >
                    {copiedKey === dns.id ? 'Copied' : 'Copy Host'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Local Hosts Blocker Generator
              </h2>
              <button
                type="button"
                onClick={() => triggerBlobDownload(hostsText, 'arsenal-hosts.txt', 'text/plain')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                Export hosts
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { k: 'ads', label: 'Ads & Trackers' },
                  { k: 'telemetry', label: 'OS & App Telemetry' },
                  { k: 'malware', label: 'Malware Sinks' },
                  { k: 'miners', label: 'Crypto-Miners' },
                ] as const
              ).map((item) => (
                <label
                  key={item.k}
                  className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={blockOpts[item.k]}
                    onChange={(e) => setBlockOpts((b) => ({ ...b, [item.k]: e.target.checked }))}
                    className="accent-blue-600"
                  />
                  {item.label}
                </label>
              ))}
            </div>
            <pre className="p-3.5 rounded-lg bg-slate-950 text-slate-200 font-mono text-[11px] leading-5 overflow-x-auto max-h-[220px]">
              {hostsText}
            </pre>
          </div>
        </div>
      )}

      {subTab === 'subnet' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              IPv4 CIDR Subnet Calculator
            </h2>
            <div className="flex flex-wrap gap-2">
              <input
                aria-label="IPv4 CIDR block"
                type="text"
                value={cidrInput}
                onChange={(e) => setCidrInput(e.target.value)}
                placeholder="10.64.0.0/24"
                className="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-sm"
              />
              {['10.64.0.0/24', '192.168.1.0/24', '172.16.0.0/16'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCidrInput(preset)}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {preset}
                </button>
              ))}
            </div>

            {!subnet.valid ? (
              <p className="text-xs text-red-600 dark:text-red-400">{subnet.error}</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-2">
                {[
                  { label: 'Network Address', val: subnet.networkAddress },
                  { label: 'Broadcast Address', val: subnet.broadcastAddress },
                  { label: 'Subnet Mask', val: subnet.netmask },
                  { label: 'Wildcard Mask', val: subnet.wildcardMask },
                  { label: 'Host Range', val: `${subnet.firstHost} – ${subnet.lastHost}` },
                  { label: 'Usable Hosts', val: subnet.usableHosts.toLocaleString() },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
                  >
                    <p className="text-slate-500 dark:text-slate-400">{row.label}</p>
                    <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                      {row.val}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#121826] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Device Network Telemetry
              </h2>
              <RefreshCw className="w-4 h-4 text-slate-400" />
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Online Status</span>
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {typeof navigator !== 'undefined' && navigator.onLine ? 'Connected' : 'Offline'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Effective Link</span>
                <span className="font-mono text-slate-900 dark:text-slate-100">
                  {netConn?.effectiveType?.toUpperCase() || 'Standard'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Estimated Downlink</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {netConn?.downlink ? `${netConn.downlink} Mbps` : 'N/A'}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Estimated RTT</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
                  {netConn?.rtt !== undefined ? `${netConn.rtt} ms` : 'N/A'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
