import express from 'express';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeed, statuses } from './seed.js';

const root = dirname(fileURLToPath(import.meta.url));
const clean = v => typeof v === 'string' ? v.trim() : '';
const dateValid = v => !v || /^\d{4}-\d{2}-\d{2}$/.test(v);
export function createApp({ file = join(root, 'data', 'workspace.json'), publish = () => {} } = {}) {
  const state = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : createSeed();
  const app = express();
  app.use(express.json());
  function save(projectId, action) {
    if (file) {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file + '.tmp', JSON.stringify(state, null, 2));
      renameSync(file + '.tmp', file);
    }
    publish({ projectId, action });
  }
  function project(req, res, next) {
    req.project = state.projects.find(p => p.id === req.params.projectId);
    if (!req.project) return res.status(404).json({ error: 'Project not found.' });
    next();
  }
  function activity(p, message) {
    p.activity.unshift({ id: randomUUID(), message, at: new Date().toISOString() });
    p.activity = p.activity.slice(0, 50);
  }
  app.get('/api/workspace', (_req, res) => res.json(state));
  app.post('/api/projects', (req, res) => {
    const name = clean(req.body.name);
    if (!name) return res.status(400).json({ error: 'Project name is required.' });
    const p = { id: randomUUID(), name, description: clean(req.body.description), memberIds: state.members.map(m => m.id), tasks: [], milestones: [], activity: [] };
    state.projects.push(p);
    activity(p, 'Project created');
    save(p.id, 'project created');
    res.status(201).json(p);
  });
  app.post('/api/projects/:projectId/members', project, (req, res) => {
    const name = clean(req.body.name);
    if (!name) return res.status(400).json({ error: 'Member name is required.' });
    let member = state.members.find(m => m.name.toLowerCase() === name.toLowerCase());
    if (member && req.project.memberIds.includes(member.id)) return res.status(400).json({ error: 'This member is already on the project.' });
    if (!member) {
      const colors = ['lavender', 'peach', 'mint', 'blue'];
      member = { id: randomUUID(), name, initials: name.split(/\s+/).slice(0, 2).map(part => part[0].toUpperCase()).join(''), color: colors[state.members.length % colors.length] };
      state.members.push(member);
    }
    req.project.memberIds.push(member.id);
    activity(req.project, 'Added team member: ' + name);
    save(req.project.id, 'member added');
    res.status(201).json(member);
  });
  app.post('/api/projects/:projectId/tasks', project, (req, res) => {
    const task = taskFields(req.body, req.project);
    if (!task) return res.status(400).json({ error: 'Enter a title and valid task details.' });
    task.id = randomUUID();
    req.project.tasks.push(task);
    activity(req.project, 'Created task: ' + task.title);
    save(req.project.id, 'task created');
    res.status(201).json(task);
  });
  app.patch('/api/projects/:projectId/tasks/:taskId', project, (req, res) => {
    const task = req.project.tasks.find(t => t.id === req.params.taskId);
    if (!task) return res.status(404).json({ error: 'Task not found.' });
    const fields = taskFields({ ...task, ...req.body }, req.project);
    if (!fields) return res.status(400).json({ error: 'Enter a title and valid task details.' });
    Object.assign(task, fields);
    activity(req.project, 'Updated task: ' + task.title);
    save(req.project.id, 'task updated');
    res.json(task);
  });
  app.delete('/api/projects/:projectId/tasks/:taskId', project, (req, res) => {
    const index = req.project.tasks.findIndex(t => t.id === req.params.taskId);
    if (index < 0) return res.status(404).json({ error: 'Task not found.' });
    const [task] = req.project.tasks.splice(index, 1);
    activity(req.project, 'Removed task: ' + task.title);
    save(req.project.id, 'task removed');
    res.json({ ok: true });
  });
  app.post('/api/projects/:projectId/milestones', project, (req, res) => {
    const name = clean(req.body.name);
    if (!name || !dateValid(req.body.due)) return res.status(400).json({ error: 'Enter a milestone name and valid date.' });
    const ms = { id: randomUUID(), name, due: clean(req.body.due), completed: false };
    req.project.milestones.push(ms);
    activity(req.project, 'Created milestone: ' + name);
    save(req.project.id, 'milestone created');
    res.status(201).json(ms);
  });
  app.patch('/api/projects/:projectId/milestones/:milestoneId', project, (req, res) => {
    const ms = req.project.milestones.find(m => m.id === req.params.milestoneId);
    if (!ms) return res.status(404).json({ error: 'Milestone not found.' });
    const name = clean(req.body.name ?? ms.name);
    const due = req.body.due ?? ms.due;
    if (!name || !dateValid(due)) return res.status(400).json({ error: 'Enter valid milestone details.' });
    Object.assign(ms, { name, due, completed: typeof req.body.completed === 'boolean' ? req.body.completed : ms.completed });
    activity(req.project, 'Updated milestone: ' + name);
    save(req.project.id, 'milestone updated');
    res.json(ms);
  });
  return app;
}
function taskFields(body, project) {
  const title = clean(body.title);
  const status = body.status || 'todo';
  const assignee = clean(body.assignee);
  const milestoneId = clean(body.milestoneId);
  if (!title || !statuses.includes(status) || !dateValid(body.due)) return null;
  if (assignee && !project.memberIds.includes(assignee)) return null;
  if (milestoneId && !project.milestones.some(m => m.id === milestoneId)) return null;
  return { title, description: clean(body.description), status, category: clean(body.category) || 'Planning', assignee, due: clean(body.due), milestoneId };
}
