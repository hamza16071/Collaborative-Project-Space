import { createServer } from 'node:http';
import { Server } from 'socket.io';
import express from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApp } from './app.js';

let io;
const app = createApp({ publish: event => io?.emit('workspace:changed', event) });
const dist = resolve('dist');
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get('/{*path}', (_req, res) => res.sendFile(resolve(dist, 'index.html')));
}
const server = createServer(app);
io = new Server(server);
io.on('connection', socket => {
  io.emit('presence', io.engine.clientsCount);
  socket.on('disconnect', () => io.emit('presence', io.engine.clientsCount));
});
server.listen(process.env.PORT || 3001, () => console.log('Workspace server listening on port ' + (process.env.PORT || 3001)));
