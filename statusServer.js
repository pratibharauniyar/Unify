const http = require('http');
require('dotenv').config();

const PORT = process.env.STATUS_PORT || 3001;

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Welcome to Unify Status Server! All core services are operational.');
    return;
  }

  if (req.method === 'GET' && pathname === '/about') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.writeHead(200);
    res.end(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>About Unify</title>
</head>
<body>
  <h1>About Unify</h1>
  <p>Unify is a central college updates, club activity, and event pass booking portal built with the MERN stack and GraphQL.</p>
</body>
</html>`);
    return;
  }

  if (req.method === 'GET' && pathname === '/info') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.writeHead(200);
    res.end(
      JSON.stringify(
        {
          app: 'Unify',
          status: 'online',
          port: Number(PORT),
          nodeVersion: process.version,
          platform: process.platform,
          uptimeSeconds: Math.round(process.uptime()),
          timestamp: new Date().toISOString(),
          request: {
            method: req.method,
            url: req.url,
            pathname,
            headers: req.headers,
          },
        },
        null,
        2
      )
    );
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(
    JSON.stringify({
      error: '404 Not Found',
      message: `Cannot ${req.method} ${pathname} on Unify Status Server`,
    })
  );
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Unify Status Server running at http://localhost:${PORT} (Port ${PORT})`);
  });
}

module.exports = server;
