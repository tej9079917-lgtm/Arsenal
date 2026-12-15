export interface SealDownloadConfig {
  url: string;
  mode: 'video' | 'audio' | 'custom';
  videoFormat: 'mp4' | 'mkv' | 'webm';
  videoQuality: 'best' | '2160' | '1440' | '1080' | '720' | '480';
  audioFormat: 'mp3' | 'm4a' | 'opus' | 'flac' | 'wav';
  audioBitrate: '320K' | '256K' | '192K' | '128K';
  embedMetadata: boolean;
  embedThumbnail: boolean;
  embedSubtitles: boolean;
  subtitleLang: string;
  downloadPlaylist: boolean;
  playlistRange: string;
  useAria2c: boolean;
  aria2cConnections: number;
  sponsorBlock: boolean;
  outputTemplate: string;
  targetPlatform: 'windows' | 'android';
  customTemplateCommand?: string;
}

export interface DetectedPlatform {
  name: string;
  supported: boolean;
  extractor: string;
}

export function detectMediaPlatform(url: string): DetectedPlatform {
  const trimmed = url.trim();
  if (!trimmed) {
    return { name: 'Waiting for URL', supported: false, extractor: 'none' };
  }
  try {
    const parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.toLowerCase();
    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      return { name: 'YouTube', supported: true, extractor: 'youtube' };
    }
    if (host.includes('vimeo.com')) {
      return { name: 'Vimeo', supported: true, extractor: 'vimeo' };
    }
    if (host.includes('twitch.tv')) {
      return { name: 'Twitch', supported: true, extractor: 'twitch' };
    }
    if (host.includes('soundcloud.com')) {
      return { name: 'SoundCloud', supported: true, extractor: 'soundcloud' };
    }
    if (host.includes('tiktok.com')) {
      return { name: 'TikTok', supported: true, extractor: 'tiktok' };
    }
    if (host.includes('instagram.com')) {
      return { name: 'Instagram', supported: true, extractor: 'instagram' };
    }
    if (host.includes('twitter.com') || host.includes('x.com')) {
      return { name: 'X / Twitter', supported: true, extractor: 'twitter' };
    }
    if (host.includes('reddit.com')) {
      return { name: 'Reddit', supported: true, extractor: 'reddit' };
    }
    if (host.includes('bandcamp.com')) {
      return { name: 'Bandcamp', supported: true, extractor: 'bandcamp' };
    }
    return { name: host.replace(/^www\./, ''), supported: true, extractor: 'generic' };
  } catch {
    return { name: 'Invalid URL', supported: false, extractor: 'invalid' };
  }
}

export function buildYtDlpCommand(config: SealDownloadConfig): string {
  const safeUrl = config.url.trim() || 'https://www.youtube.com/watch?v=dQw4w9WgXcQ';

  if (config.mode === 'custom' && config.customTemplateCommand?.trim()) {
    const cmd = config.customTemplateCommand.trim();
    return cmd.includes('{url}') ? cmd.replaceAll('{url}', `"${safeUrl}"`) : `${cmd} "${safeUrl}"`;
  }

  const args: string[] = ['yt-dlp'];

  if (config.mode === 'audio') {
    args.push('-x');
    args.push('--audio-format', config.audioFormat);
    args.push('--audio-quality', config.audioBitrate);
  } else {
    if (config.videoQuality === 'best') {
      args.push('-f', `bestvideo+bestaudio/best`);
    } else {
      args.push(
        '-f',
        `bestvideo[height<=${config.videoQuality}]+bestaudio/best[height<=${config.videoQuality}]`
      );
    }
    args.push('--merge-output-format', config.videoFormat);
  }

  if (config.embedMetadata) {
    args.push('--embed-metadata');
  }
  if (config.embedThumbnail) {
    args.push('--embed-thumbnail');
  }
  if (config.embedSubtitles && config.mode === 'video') {
    args.push('--write-subs', '--embed-subs', '--sub-langs', config.subtitleLang || 'en');
  }

  if (config.downloadPlaylist) {
    args.push('--yes-playlist');
    if (config.playlistRange.trim()) {
      args.push('--playlist-items', config.playlistRange.trim());
    }
  } else {
    args.push('--no-playlist');
  }

  if (config.useAria2c) {
    const conns = Math.max(2, Math.min(16, config.aria2cConnections || 8));
    args.push('--downloader', 'aria2c', '--downloader-args', `"aria2c:-x ${conns} -s ${conns} -k 1M"`);
  }

  if (config.sponsorBlock) {
    args.push('--sponsorblock-remove', 'sponsor,intro,outro');
  }

  const outDir =
    config.targetPlatform === 'windows'
      ? '%USERPROFILE%\\Downloads\\Arsenal'
      : '/storage/emulated/0/Download/Arsenal';
  const sep = config.targetPlatform === 'windows' ? '\\' : '/';
  const tpl = config.outputTemplate.trim() || '%(title)s [%(id)s].%(ext)s';
  args.push('-o', `"${outDir}${sep}${tpl}"`);
  args.push(`"${safeUrl}"`);

  return args.join(' ');
}

export function generateSealScript(config: SealDownloadConfig): {
  filename: string;
  content: string;
} {
  const command = buildYtDlpCommand(config);
  if (config.targetPlatform === 'windows') {
    return {
      filename: 'arsenal-mediavault-download.bat',
      content: [
        '@echo off',
        'echo Arsenal MediaVault Downloader (Windows)',
        'if not exist "%USERPROFILE%\\Downloads\\Arsenal" mkdir "%USERPROFILE%\\Downloads\\Arsenal"',
        command,
        'echo Download finished.',
        'pause',
      ].join('\r\n'),
    };
  }
  return {
    filename: 'arsenal-mediavault-download.sh',
    content: [
      '#!/data/data/com.termux/files/usr/bin/bash',
      'echo "Arsenal MediaVault Downloader (Android Termux)"',
      'mkdir -p /storage/emulated/0/Download/Arsenal',
      command,
      'echo "Download finished."',
    ].join('\n'),
  };
}
