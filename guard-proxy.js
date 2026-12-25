// Local proxy that yt-dlp goes through in public mode. It refuses private and
// internal addresses at connection time, so redirects and DNS tricks are covered too.
import dns from 'node:dns';
import http from 'node:http';
import net from 'node:net';

const blocked = new net.BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['224.0.0.0', 4], ['240.0.0.0', 4],
]) blocked.addSubnet(address, prefix, 'ipv4');

const publicV6 = new net.BlockList();
publicV6.addSubnet('2000::', 3, 'ipv6');
const tunnelV6 = new net.BlockList();
tunnelV6.addSubnet('2002::', 16, 'ipv6');
tunnelV6.addSubnet('2001::', 32, 'ipv6');

export function isPublicAddress(ip) {
  const family = net.isIP(ip);
  if (family === 4) return !blocked.check(ip, 'ipv4');
  if (family === 6) return publicV6.check(ip, 'ipv6') && !tunnelV6.check(ip, 'ipv6');
  return false;
}

async function resolvePublic(host) {
  const name = host.replace(/^\[|\]$/g, '');
  const found = await dns.promises.lookup(name, { all: true, verbatim: false });
  const match = found.find((entry) => isPublicAddress(entry.address));
  if (!match) throw new Error('blocked address');
  return match.address;
}

const allowedPort = (port) => port === 80 || port === 443 || port >= 1024;

export function startGuardProxy() {
  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url);
      const port = Number(url.port) || 80;
      if (url.protocol !== 'http:' || !allowedPort(port)) throw new Error('blocked');
      const address = await resolvePublic(url.hostname);
      const headers = { ...req.headers, host: url.host };
      delete headers['proxy-connection'];
      delete headers['proxy-authorization'];
      const upstream = http.request(
        { host: address, port, method: req.method, path: url.pathname + url.search, headers },
        (reply) => {
          res.writeHead(reply.statusCode, reply.headers);
          reply.pipe(res);
          reply.on('error', () => res.destroy());
        },
      );
      upstream.on('error', () => (res.headersSent ? res.destroy() : res.writeHead(502).end()));
      res.on('close', () => upstream.destroy());
      req.pipe(upstream);
    } catch {
      res.writeHead(403).end();
    }
  });

  server.on('connect', async (req, client, head) => {
    client.on('error', () => {});
    try {
      const url = new URL(`http://${req.url}`);
      const port = Number(url.port) || 80;
      if (!allowedPort(port)) throw new Error('blocked');
      const address = await resolvePublic(url.hostname);
      const upstream = net.connect(port, address, () => {
        client.write('HTTP/1.1 200 Connection Established\r\n\r\n');
        if (head.length) upstream.write(head);
        upstream.pipe(client);
        client.pipe(upstream);
      });
      upstream.on('error', () => client.destroy());
      upstream.on('close', () => client.destroy());
      client.on('close', () => upstream.destroy());
    } catch {
      client.end('HTTP/1.1 403 Forbidden\r\n\r\n');
    }
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => resolve(`http://127.0.0.1:${server.address().port}`));
  });
}
