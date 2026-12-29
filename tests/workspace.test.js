import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { io as connect } from 'socket.io-client';
import { createApp } from '../server/app.js';

test('shared project tasks, milestones and live updates', async () => {
  let sockets;
  const app = createApp({ file: null, publish: event => sockets.emit('workspace:changed', event) });
  const server = createServer(app);
  sockets = new Server(server);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  const client = connect(url, { forceNew: true, transports: ['websocket'] });
  const post = async (path, method, body) => {
    const response = await fetch(url + '/api' + path, {
      method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    return { status: response.status, data: await response.json() };
  };
  try {
    await new Promise((resolve, reject) => { client.once('connect', resolve); client.once('connect_error', reject); });
    const created = await post('/projects', 'POST', { name: 'Test project' });
    assert.equal(created.status, 201);
    const base = '/projects/' + created.data.id;
    const ms = await post(base + '/milestones', 'POST', { name: 'Launch', due: '2027-04-01' });
    assert.equal(ms.status, 201);
    const changed = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Live update timed out')), 5000);
      client.once('workspace:changed', event => { clearTimeout(timer); resolve(event); });
    });
    const task = await post(base + '/tasks', 'POST', { title: 'Prepare demo', status: 'todo', milestoneId: ms.data.id });
    assert.equal(task.status, 201);
    assert.equal((await changed).projectId, created.data.id);
    const moved = await post(base + '/tasks/' + task.data.id, 'PATCH', { status: 'done' });
    assert.equal(moved.data.status, 'done');
    const invalid = await post(base + '/tasks', 'POST', { title: '', status: 'todo' });
    assert.equal(invalid.status, 400);
    const completed = await post(base + '/milestones/' + ms.data.id, 'PATCH', { completed: true });
    assert.equal(completed.data.completed, true);
    const member = await post(base + '/members', 'POST', { name: 'Jordan Lee' });
    assert.equal(member.status, 201);
    const workspace = await (await fetch(url + '/api/workspace')).json();
    const project = workspace.projects.find(p => p.id === created.data.id);
    assert.equal(project.tasks[0].status, 'done');
    assert.ok(project.memberIds.includes(member.data.id));
    const removed = await fetch(url + '/api' + base + '/tasks/' + task.data.id, { method: 'DELETE' });
    assert.equal(removed.status, 200);
  } finally {
    client.disconnect();
    await new Promise(resolve => sockets.close(resolve));
  }
});
