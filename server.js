import express from 'express';
import { spawn } from 'node:child_process';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startGuardProxy } from './guard-proxy.js';

const PORT = Number(process.env.PORT) || 3000;
const LAN = process.argv.includes('--lan');
const PUBLIC = process.argv.includes('--public');
const PASSWORD = process.env.APP_PASSWORD || '';
const HOST = LAN || PUBLIC ? '0.0.0.0' : '127.0.0.1';

const YTDLP = process.env.YTDLP_PATH || 'yt-dlp';
const MAX_ACTIVE = 3;
const MAX_LOOKUPS = 4;
const JOB_TTL_MS = (PUBLIC ? 15 : 60) * 60 * 1000;

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'video-downloader-'));
const jobs = new Map();

const BASE_ARGS = [
  '--ignore-config',
  '--no-playlist',
  '--encoding', 'utf-8',
  '--js-runtimes', `node:${process.execPath}`,
];
// On a public server, block internal addresses and cap the file size.
if (PUBLIC) BASE_ARGS.push('--proxy', await startGuardProxy(), '--max-filesize', '1G');

function parseUrl(value) {
  try {
    const url = new URL(String(value).trim());
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

// A site that refuses this server. On a phone the page then hands the link to an app on the phone itself.
const BLOCKED = /not a bot|HTTP Error 429|IP address is blocked|Unable to download webpage: HTTP Error 403/i;

function explain(stderr) {
  if (/ffmpeg.*(not found|not installed)|ffprobe and ffmpeg not found/i.test(stderr)) return 'برنامج ffmpeg غير مثبت على الجهاز.';
  if (/audio codec|does not contain any stream|contains no audio/i.test(stderr)) return 'هذا الفيديو بلا صوت. اختر "فيديو" لتحميله.';
  if (/DRM/i.test(stderr)) return 'هذا الفيديو محمي بنظام DRM ولا يمكن تحميله.';
  if (BLOCKED.test(stderr)) {
    return PUBLIC
      ? 'هذا الموقع يحظر الطلبات القادمة من الخادم. لا يمكن تحميل هذا الرابط من هنا.'
      : 'الموقع رفض الطلب مؤقتًا. أوقف VPN إن كان مفعّلًا، ثم حاول بعد قليل.';
  }
  if (/private|log ?in|sign in|cookies|members-only/i.test(stderr)) return 'هذا الفيديو خاص أو يتطلب تسجيل الدخول.';
  if (/Unsupported URL|no video/i.test(stderr)) return 'لم يُعثر على فيديو في هذا الرابط.';
  if (/unavailable|404|removed/i.test(stderr)) return 'الفيديو غير متاح أو تم حذفه.';
  return PUBLIC ? 'تعذر تحميل هذا الرابط. أعد المحاولة بعد قليل.' : 'تعذرت معالجة الرابط. جرّب تحديث yt-dlp ثم أعد المحاولة.';
}

// Arguments go in as an array (no shell), and "--" keeps the URL from being read as an option.
function runYtDlp(args, url) {
  // A group of its own, so that stop() also reaches the ffmpeg it starts.
  return spawn(YTDLP, [...BASE_ARGS, ...args, '--', url], { windowsHide: true, detached: process.platform !== 'win32' });
}

// Ends yt-dlp and the ffmpeg under it: a conversion left behind would slow down every later download.
function stop(child) {
  if (!child?.pid || child.exitCode !== null || child.signalCode !== null) return;
  if (process.platform === 'win32') return void spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true }).on('error', () => child.kill());
  try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill(); }
}

function spawnError(err) {
  return err.code === 'ENOENT' ? 'برنامج yt-dlp غير مثبت على الجهاز.' : 'تعذر تشغيل yt-dlp.';
}

// Facebook puts "9.4K views · 201 reactions | " before the real title.
function cleanTitle(text) {
  return text.replace(/^(?:[\d.,]+\s*[KMB]?\s+(?:views|reactions|comments|shares)\s*·?\s*)+[|｜]\s*/i, '').trim() || text;
}

function run(command, args) {
  return new Promise((resolve) => {
    let out = '';
    const child = spawn(command, args, { windowsHide: true });
    child.stdout.on('data', (d) => (out += d));
    child.on('error', () => resolve(null));
    child.on('close', (code) => resolve(code === 0 ? out : null));
  });
}

// Which video to take. The iPhone opens H.264, so that comes first, but never a tiny copy of it:
// Facebook names no codec for its "hd" and "sd" files (they are H.264), and a named 144p would win over them.
const named = (height) => ['bv*', 'b'].map((kind) => `${kind}[vcodec~="^(avc|h264)"][height>=${height}]${kind === 'b' ? '' : '+ba'}`);
const anyVideo = [...named(340), 'b[format_id=sd]', 'bv*+ba', 'b'];
const videoChoice = (quality) => (quality !== 'best' && Number(quality) < 700 ? anyVideo : [...named(700), 'b[format_id=hd]', ...anyVideo]).join('/');

// The picture size of a finished file ("720p"), and whether the iPhone plays it. Null when ffprobe cannot tell.
async function inspect(file) {
  const out = await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,codec_tag_string,width,height', '-of', 'json', file]);
  try {
    const video = JSON.parse(out).streams[0];
    return {
      playable: video.codec_name === 'h264' || (video.codec_name === 'hevc' && video.codec_tag_string === 'hvc1'),
      picture: `${Math.min(video.width, video.height)}p`,
    };
  } catch {
    return { playable: null, picture: null };
  }
}

// Last step of a job: check the codec, and put it in a MOV file if that was asked for.
async function finishJob(job, name, format) {
  if (format === 'mp4' || format === 'mov') {
    job.phase = 'process';
    const file = path.join(job.dir, name);
    Object.assign(job, await inspect(file));
    if (format === 'mov' && job.playable) {
      const target = `${path.parse(name).name}.mov`;
      const made = await run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-map', '0:v:0', '-map', '0:a:0?', '-c', 'copy', path.join(job.dir, target)]);
      if (made !== null) {
        fs.rmSync(file);
        name = target;
      }
    }
  }
  Object.assign(job, { status: 'done', percent: 100, file: name, size: fs.statSync(path.join(job.dir, name)).size });
}

// One line per download in the server log, without the link: what the site offered and what was taken.
function logChoice(job, format, quality, json) {
  try {
    const short = (codec) => (codec === 'none' ? '-' : (codec ?? '?').split('.')[0]);
    const offered = JSON.parse(json).map((f) => `${f.format_id}:${f.width && f.height ? `${Math.min(f.width, f.height)}p` : '?'}/${short(f.vcodec)}/${short(f.acodec)}/${f.ext}`);
    console.log(`${job.info?.source ?? '?'} ${format} ${quality}: took ${job.took} of ${offered.length > 40 ? [...offered.slice(0, 40), '...'].join(' ') : offered.join(' ')}`);
  } catch {
    // Only a note in the log.
  }
}

function removeJob(id) {
  const job = jobs.get(id);
  if (!job) return;
  stop(job.child);
  jobs.delete(id);
  fs.rm(job.dir, { recursive: true, force: true }, () => {});
}

const sha256 = (text) => createHash('sha256').update(text).digest();

const app = express();
app.get('/healthz', (req, res) => res.json({ ok: true, minutesUp: Math.floor(process.uptime() / 60) }));

app.use((req, res, next) => {
  // X-App lets sw.js tell our pages from the host's "loading" page.
  res.set({ 'X-Robots-Tag': 'noindex, nofollow', 'X-App': 'video-downloader' });
  next();
});

// Optional Basic Auth: set APP_PASSWORD to turn it on (any username).
if (PASSWORD) {
  app.use((req, res, next) => {
    const [scheme, token = ''] = (req.headers.authorization ?? '').split(' ');
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    const given = decoded.slice(decoded.indexOf(':') + 1);
    if (scheme.toLowerCase() === 'basic' && timingSafeEqual(sha256(given), sha256(PASSWORD))) return next();
    res.set('WWW-Authenticate', 'Basic realm="Video Downloader", charset="UTF-8"').status(401).json({ error: 'كلمة المرور مطلوبة.' });
  });
}

app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(import.meta.dirname, 'public')));

// Title of a YouTube video or playlist, from YouTube's public oEmbed address.
async function sendTitle(res, page) {
  try {
    const reply = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(page)}`, { signal: AbortSignal.timeout(6000) });
    if ([400, 401, 403, 404].includes(reply.status)) return res.status(404).json({ error: 'غير متاح.', hidden: true });
    if (!reply.ok) throw new Error(`oEmbed ${reply.status}`);
    const { title, author_name: author, thumbnail_url: thumbnail } = await reply.json();
    res.json({ title, author, thumbnail });
  } catch {
    res.status(502).json({ error: 'تعذر جلب العنوان.' });
  }
}
app.get('/api/title/:id', (req, res) => {
  if (!/^[\w-]{11}$/.test(req.params.id)) return res.status(400).json({ error: 'الرابط غير صالح.' });
  return sendTitle(res, `https://www.youtube.com/watch?v=${req.params.id}`);
});
app.get('/api/title/list/:id', (req, res) => {
  if (!/^[\w-]{12,80}$/.test(req.params.id)) return res.status(400).json({ error: 'الرابط غير صالح.' });
  return sendTitle(res, `https://www.youtube.com/playlist?list=${req.params.id}`);
});

/* ---------- YouTube search: search.py answers, one line for each question ---------- */
const PYTHON = process.env.PYTHON_PATH || (process.platform === 'win32' ? 'python' : 'python3');
const SEARCH_TIMEOUT = 20_000, SEARCH_KEEP = 10 * 60 * 1000;
const asked = new Map(); // questions still waiting: id -> { resolve, reject }
const answers = new Map(); // recent answers: "page|words" -> { at, answer }
let seeker = null, questions = 0;
function startSeeker() {
  const child = spawn(PYTHON, ['-u', path.join(import.meta.dirname, 'search.py')], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'], env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  seeker = child;
  let rest = '';
  child.stdout.setEncoding('utf8').on('data', (chunk) => {
    const lines = (rest + chunk).split('\n');
    rest = lines.pop();
    for (const line of lines) {
      if (!line.startsWith('{')) continue;
      const { id, error, ...answer } = JSON.parse(line);
      if (error) asked.get(id)?.reject(new Error(error)); else asked.get(id)?.resolve(answer);
    }
  });
  child.stdin.on('error', () => {});
  const gone = () => {
    if (seeker !== child) return;
    seeker = null;
    for (const { reject } of [...asked.values()]) reject(new Error('search.py stopped'));
  };
  child.on('error', gone).on('exit', gone);
  return child;
}
function searchYouTube(words, page) {
  const key = `${page}|${words.toLowerCase()}`, known = answers.get(key);
  if (known && Date.now() - known.at < SEARCH_KEEP) return Promise.resolve(known.answer);
  const id = ++questions;
  return new Promise((resolve, reject) => {
    asked.set(id, { resolve, reject });
    setTimeout(() => { if (asked.has(id)) { reject(new Error('timed out')); seeker?.kill(); } }, SEARCH_TIMEOUT).unref();
    (seeker ?? startSeeker()).stdin.write(`${JSON.stringify({ id, words, page })}\n`);
  }).then((answer) => {
    answers.set(key, { at: Date.now(), answer });
    if (answers.size > 100) answers.delete(answers.keys().next().value);
    return answer;
  }).finally(() => asked.delete(id));
}
app.post('/api/search', async (req, res) => {
  const words = String(req.body?.words ?? '').replace(/\s+/g, ' ').trim().slice(0, 120);
  const page = Number(req.body?.page) || 1;
  if (!words || !Number.isInteger(page) || page < 1 || page > 5) return res.status(400).json({ error: 'اكتب كلمات البحث أولًا.' });
  if (asked.size >= MAX_LOOKUPS) return res.status(429).json({ error: 'الموقع مشغول الآن. حاول بعد قليل.' });
  try {
    res.json(await searchYouTube(words, page));
  } catch (err) {
    console.error(`Search failed: ${err.message.replaceAll(words, '(words)')}`); // what was searched for stays out of the log
    res.status(502).json({ error: BLOCKED.test(err.message) ? 'YouTube يرفض البحث من الخادم الآن.' : 'تعذر البحث الآن. أعد المحاولة بعد قليل.' });
  }
});

let lookups = 0;
// Used only by pages saved on a phone before December 30, 2026.
app.post('/api/info', (req, res) => {
  const url = parseUrl(req.body?.url);
  if (!url) return res.status(400).json({ error: 'الرابط غير صالح.' });

  if (lookups >= MAX_LOOKUPS) return res.status(429).json({ error: 'الموقع مشغول الآن. حاول بعد قليل.' });

  lookups += 1;
  const child = runYtDlp(['--dump-single-json', '--playlist-items', '1'], url);
  child.once('close', () => { lookups -= 1; });
  const timer = setTimeout(() => stop(child), 60_000);
  let out = '';
  let err = '';
  child.stdout.setEncoding('utf8').on('data', (d) => (out += d));
  child.stderr.setEncoding('utf8').on('data', (d) => (err += d));

  child.on('error', (e) => {
    clearTimeout(timer);
    if (!res.headersSent) res.status(500).json({ error: spawnError(e) });
  });
  child.on('close', (code) => {
    clearTimeout(timer);
    if (res.headersSent) return;
    if (code !== 0) {
      console.error(err.trim());
      return res.status(422).json({ error: explain(err), blocked: PUBLIC && BLOCKED.test(err) });
    }
    try {
      const data = JSON.parse(out);
      const info = data.entries?.[0] ?? data;
      const videos = (info.formats ?? []).filter((f) => f.vcodec !== 'none' && f.height >= 144);
      // Offer the resolutions that exist in H.264 (or an unnamed codec, which is H.264 in practice).
      const friendly = videos.filter((f) => !f.vcodec || /^(avc|h264)/.test(f.vcodec));
      const heights = [...new Set((friendly.length ? friendly : videos).map((f) => f.height))].sort((a, b) => b - a);
      res.json({
        title: cleanTitle(info.title ?? 'فيديو'),
        thumbnail: info.thumbnail ?? null,
        duration: info.duration ?? null,
        source: info.extractor_key ?? null,
        heights,
      });
    } catch {
      res.status(422).json({ error: 'لم يُعثر على فيديو في هذا الرابط.' });
    }
  });
});

app.post('/api/jobs', (req, res) => {
  const url = parseUrl(req.body?.url);
  // Pages saved before formats existed send quality "audio".
  const oldAudio = req.body?.quality === 'audio';
  const quality = oldAudio ? 'best' : String(req.body?.quality ?? 'best');
  const format = oldAudio ? 'mp3' : String(req.body?.format ?? 'mp4');
  if (!url) return res.status(400).json({ error: 'الرابط غير صالح.' });
  if (!/^(best|\d{3,4})$/.test(quality) || !/^(mp4|mov|mp3|m4a)$/.test(format)) {
    return res.status(400).json({ error: 'الصيغة أو الجودة غير صالحة.' });
  }
  const active = [...jobs.values()].filter((j) => j.status === 'running').length;
  if (active >= MAX_ACTIVE) {
    return res.status(429).json({ error: 'توجد تحميلات كثيرة قيد التنفيذ. انتظر انتهاء أحدها.' });
  }

  const id = randomUUID();
  const dir = path.join(ROOT, id);
  fs.mkdirSync(dir);

  const choice = {
    // Converting ten minutes of sound takes minutes on a small server, and copying it takes seconds.
    // So a source that already has the wanted codec comes first, then a small MP4.
    // TikTok's "audio" is the song attached to the post, not what is heard in the video.
    mp3: ['-f', 'ba[format_id!=audio]/b/ba', '-S', 'acodec:mp3,vext,res:480', '-x', '--audio-format', 'mp3', '--audio-quality', '0', '--ppa', 'ExtractAudio+ffmpeg_o:-compression_level 7'],
    m4a: ['-f', 'ba[ext=m4a][format_id!=audio]/ba[format_id!=audio]/b/ba', '-S', 'acodec:aac,vext,aext,res:480', '-x', '--audio-format', 'm4a'],
  }[format] ?? [
    '-f', videoChoice(quality),
    // The iPhone opens H.264 with AAC, not VP9 or AV1, so the codec comes before the resolution.
    // When a site does not name the codec, an MP4 file is the safe one (not AVI or OGV).
    '-S', `vcodec:h264,vext,${quality === 'best' ? 'res' : `res:${quality}`},acodec:aac`,
    '--merge-output-format', 'mp4',
    '--remux-video', 'mp4',
  ];

  const child = runYtDlp([
    ...choice,
    '--playlist-items', '1',
    // Title and picture, printed once the video is found and before the download starts.
    '--print', 'before_dl:INFO|%(.{title,thumbnail,duration,extractor_key,format_id})j',
    '--print', 'before_dl:FORMATS|%(formats.:.{format_id,ext,vcodec,acodec,height,width})j', '--no-quiet',
    '--newline', '--progress',
    '--progress-template', 'download:PROGRESS|%(progress._percent_str)s|%(progress._speed_str)s',
    '-P', dir,
    '-o', '%(title).120B.%(ext)s',
  ], url);

  const job = { dir, child, status: 'running', percent: 0, speed: '', phase: 'search', info: null, blocked: false, file: null, size: 0, playable: null, picture: null, error: null };
  jobs.set(id, job);

  let err = '';
  let buffer = '';
  child.stdout.setEncoding('utf8').on('data', (chunk) => {
    buffer += chunk;
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop();
    for (const line of lines) {
      if (line.startsWith('INFO|')) {
        try {
          const found = JSON.parse(line.slice(5));
          job.info = {
            title: cleanTitle(found.title ?? 'فيديو'),
            thumbnail: found.thumbnail ?? null,
            duration: found.duration ?? null,
            source: found.extractor_key ?? null,
          };
          job.took = found.format_id;
        } catch {
          // The download goes on without a title.
        }
      } else if (line.startsWith('FORMATS|')) {
        logChoice(job, format, quality, line.slice(8));
      } else if (line.startsWith('PROGRESS|')) {
        const [, percent, speed] = line.split('|');
        job.phase = 'download';
        job.percent = Number.parseFloat(percent) || 0;
        job.speed = /^\s*[\d.]+/.test(speed) ? speed.trim() : '';
      } else if (/^\[(Merger|ExtractAudio|VideoRemuxer)\]/.test(line)) {
        job.phase = 'process';
      }
    }
  });
  child.stderr.setEncoding('utf8').on('data', (d) => (err += d));

  child.on('error', (e) => {
    job.status = 'error';
    job.error = spawnError(e);
  });
  child.on('close', (code) => {
    job.child = null;
    setTimeout(() => removeJob(id), JOB_TTL_MS).unref();
    if (job.status === 'error' || !jobs.has(id)) return;
    const file = code === 0
      ? fs.readdirSync(dir).find((name) => !/\.(part|ytdl)$/.test(name))
      : null;
    if (file) {
      finishJob(job, file, format).catch((e) => {
        console.error('finish', e.message);
        Object.assign(job, { status: 'error', error: 'تعذر تجهيز الملف. أعد المحاولة.' });
      });
    } else {
      console.error(err.trim());
      Object.assign(job, {
        status: 'error',
        blocked: PUBLIC && BLOCKED.test(err),
        error: code === 0 ? 'حجم الملف أكبر من الحد المسموح. جرّب جودة أقل.' : explain(err),
      });
    }
  });

  res.status(201).json({ id });
});

app.get('/api/jobs/:id', (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: 'انتهت صلاحية هذا التحميل.' });
  const { status, percent, speed, phase, info, blocked, size, playable, picture, error } = job;
  const name = job.file && cleanTitle(job.file);
  res.json({ status, percent, speed, phase, info, blocked, name, size, playable, picture, error });
});

app.delete('/api/jobs/:id', (req, res) => {
  removeJob(req.params.id);
  res.sendStatus(204);
});

app.get('/api/jobs/:id/file', (req, res) => {
  const job = jobs.get(req.params.id);
  if (job?.status !== 'done') return res.status(404).send('الملف غير متاح.');
  res.download(job.file, cleanTitle(job.file), { root: job.dir });
});

app.listen(PORT, HOST, (error) => {
  if (error) throw error;
  console.log(`Open: http://localhost:${PORT}`);
  if (PUBLIC) startSeeker(); // so that the first search is quick too
  if (LAN) {
    for (const addr of Object.values(os.networkInterfaces()).flat()) {
      if (addr.family === 'IPv4' && !addr.internal) console.log(`Phone: http://${addr.address}:${PORT}`);
    }
  }
});

// Render stops a free instance after 15 minutes without requests, so call our own public
// address every minute. The workspace shares 750 free hours a month with other services
// (raff-push uses about 170), so this rests at night: 17 hours a day is about 530 a month.
const SELF = process.env.RENDER_EXTERNAL_URL;
const AWAKE_FROM = 7;
const AWAKE_ZONE = 'Asia/Hebron';
if (PUBLIC && SELF) {
  const hour = new Intl.DateTimeFormat('en-GB', { timeZone: AWAKE_ZONE, hour: '2-digit', hourCycle: 'h23' });
  setInterval(() => {
    if (Number(hour.format(new Date())) < AWAKE_FROM) return;
    fetch(`${SELF}/healthz`, { signal: AbortSignal.timeout(20_000) })
      .then((reply) => reply.arrayBuffer())
      .catch((e) => console.error('keep-awake', e.message));
  }, 60_000).unref();

  // Wake the reading reminder server (branch raff-reader) a few minutes before its next
  // reminder. Its reply says how many minutes are left; it then waits for the exact time itself.
  const remind = async () => {
    let wait = 10;
    if (Number(hour.format(new Date())) >= AWAKE_FROM) {
      try {
        const reply = await fetch('https://raff-push.onrender.com/tick', { signal: AbortSignal.timeout(90_000) });
        const { next } = await reply.json();
        wait = !Number.isFinite(next) ? 60 : next > 14 ? Math.min(60, next - 8) : next + 5;
      } catch (e) {
        console.error('reminders', e.message);
      }
    }
    setTimeout(remind, Math.max(5, wait) * 60_000).unref();
  };
  remind();
}

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    for (const job of jobs.values()) stop(job.child);
    seeker?.kill();
    fs.rmSync(ROOT, { recursive: true, force: true });
    process.exit(0);
  });
}
