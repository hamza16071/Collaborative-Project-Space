import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { io } from 'socket.io-client';
import {
  Activity, ArrowDownUp, ArrowRight, CalendarDays, Check, CheckCircle2, ChevronDown,
  Circle, CircleDot, ClipboardList, Columns3, Flag, FolderKanban, Layers3, Link2,
  ListFilter, MoreHorizontal, Plus, Radio, Search, Sparkles, Users, X
} from 'lucide-react';
import './style.css';

const columns = [
  { id: 'todo', label: 'To do', icon: Circle },
  { id: 'progress', label: 'In progress', icon: CircleDot },
  { id: 'review', label: 'In review', icon: ClipboardList },
  { id: 'done', label: 'Done', icon: CheckCircle2 }
];
const categories = ['Design', 'Research', 'Engineering', 'Planning'];
const views = [
  { id: 'board', label: 'Board', icon: Columns3 },
  { id: 'milestones', label: 'Milestones', icon: Flag },
  { id: 'activity', label: 'Activity', icon: Activity }
];
async function request(path, method = 'GET', body) {
  const response = await fetch('/api' + path, {
    method, headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}
function formatDate(value) {
  if (!value) return 'No date';
  return new Date(value.length === 10 ? value + 'T12:00:00' : value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function Avatar({ member, size = 'normal' }) {
  return <span className={'avatar ' + (member?.color || 'neutral') + ' ' + size} title={member?.name || 'Unassigned'}>{member?.initials || '–'}</span>;
}
function App() {
  const [data, setData] = useState(null);
  const [projectId, setProjectId] = useState(() => new URLSearchParams(location.search).get('project') || 'atlas');
  const [view, setView] = useState('board');
  const [connected, setConnected] = useState(false);
  const [clients, setClients] = useState(0);
  const [modal, setModal] = useState(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [sort, setSort] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const refresh = async () => { const d = await request('/workspace'); setData(d); };
  useEffect(() => {
    refresh().catch(e => setError(e.message));
    const socket = io();
    socket.on('connect', () => { setConnected(true); refresh().catch(e => setError(e.message)); });
    socket.on('disconnect', () => setConnected(false));
    socket.on('presence', setClients);
    socket.on('workspace:changed', () => refresh().catch(e => setError(e.message)));
    return () => socket.disconnect();
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') { setModal(null); setFilterOpen(false); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const project = data?.projects.find(p => p.id === projectId) || data?.projects[0];
  const members = data?.members || [];
  const member = id => members.find(m => m.id === id);
  const projectMembers = project?.memberIds.map(member).filter(Boolean) || [];
  const tasks = useMemo(() => {
    const list = (project?.tasks || []).filter(t =>
      (filter === 'all' || t.category === filter) &&
      (t.title + ' ' + t.description).toLowerCase().includes(query.toLowerCase()));
    return sort ? [...list].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999')) : list;
  }, [project, filter, query, sort]);
  function selectProject(id) {
    setProjectId(id); setView('board'); setQuery(''); setFilter('all');
    history.replaceState(null, '', '?project=' + encodeURIComponent(id));
  }
  async function mutate(path, method, body, message) {
    setBusy(true); setError('');
    try {
      const result = await request(path, method, body);
      await refresh();
      setToast(message); setModal(null);
      return result;
    } catch (e) { setError(e.message); return null; }
    finally { setBusy(false); }
  }
  const base = '/projects/' + project?.id;
  async function share() {
    const url = new URL(location.href); url.searchParams.set('project', project.id);
    try { await navigator.clipboard.writeText(url.toString()); setToast('Project link copied'); }
    catch { setModal({ type: 'share', url: url.toString() }); }
  }
  async function moveTask(id, status) {
    const task = project.tasks.find(t => t.id === id);
    if (task && task.status !== status) await mutate(base + '/tasks/' + id, 'PATCH', { status }, 'Task moved');
  }
  if (!data || !project) return <div className="loading">{error || 'Loading your workspace…'}</div>;
  const done = project.tasks.filter(t => t.status === 'done').length;
  const completed = project.milestones.filter(m => m.completed).length;
  return <div className="app">
    <aside className="sidebar">
      <div className="brand"><span className="brand-mark"><Layers3 size={23} strokeWidth={2.3}/></span><span>InternSpace</span></div>
      <div className="workspace-label">WORKSPACE</div>
      <div className="workspace-switch"><span className="workspace-icon"><Sparkles size={17}/></span><div><strong>Intern workspace</strong><small>Team workspace</small></div></div>
      <div className="side-heading"><span>PROJECTS</span><button className="icon-button" aria-label="Create project" onClick={() => setModal({ type: 'project' })}><Plus size={17}/></button></div>
      <nav className="project-list">{data.projects.map((p, i) => <button key={p.id} className={'project-link ' + (p.id === project.id ? 'selected' : '')} onClick={() => selectProject(p.id)}>
        <FolderKanban size={18}/><span>{p.name}</span>{p.id === project.id && <span className="selected-dot"/>}
      </button>)}</nav>
      <div className="sidebar-bottom">
        <div className="team-caption"><Users size={16}/> Project team <button className="icon-button" aria-label="Add team member" onClick={() => setModal({ type: 'member' })}><Plus size={15}/></button></div>
        <div className="team-list">{projectMembers.map(m => <div className="team-person" key={m.id}><Avatar member={m}/><span>{m.name}</span></div>)}</div>
      </div>
    </aside>
    <main>
      <header className="topbar">
        <div className="breadcrumb"><span>Workspace</span><span className="slash">/</span><strong>Projects</strong>
          <select className="mobile-projects" aria-label="Select project" value={project.id} onChange={e => selectProject(e.target.value)}>{data.projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          <button className="mobile-add icon-button" aria-label="Create project" onClick={() => setModal({ type: 'project' })}><Plus size={16}/></button>
        </div>
        <div className="top-actions"><span className={'live ' + (connected ? '' : 'offline')}><i/>{connected ? 'Live sync' : 'Reconnecting'}</span>
          <span className="top-divider"/><button className="avatar-stack" title="Add team member" aria-label="Add team member" onClick={() => setModal({ type: 'member' })}>{projectMembers.map(m => <Avatar key={m.id} member={m}/>)}</button>
        </div>
      </header>
      <div className="content">
        <section className="hero">
          <div className="hero-main"><div className="project-art"><FolderKanban size={29} strokeWidth={1.8}/></div>
            <div><div className="eyebrow">PROJECT WORKSPACE</div><h1>{project.name}</h1></div>
          </div>
          <button className="button secondary" onClick={share}><Link2 size={16}/> Share project</button>
        </section>
        <p className="description">{project.description || 'Shared project workspace'}</p>
        <div className="stats">
          <div><CheckCircle2 size={16}/><strong>{done}/{project.tasks.length}</strong> tasks done</div>
          <span className="stat-sep"/>
          <div><Flag size={16}/><strong>{completed}/{project.milestones.length}</strong> milestones</div>
          <span className="stat-sep"/>
          <div><Users size={16}/><strong>{projectMembers.length}</strong> members</div>
        </div>
        <div className="tabs" role="tablist">{views.map(v => <button key={v.id} role="tab" aria-selected={view === v.id} className={view === v.id ? 'active' : ''} onClick={() => setView(v.id)}><v.icon size={17}/>{v.label}</button>)}</div>
        {view === 'board' && <>
          <div className="board-toolbar">
            <div><h2>Task board</h2><p>Organize and move tasks across your workflow.</p></div>
            <div className="toolbar-actions">
              <label className="search"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tasks" aria-label="Search tasks"/></label>
              <div className="filter-wrap"><button className={'button secondary square ' + (filter !== 'all' ? 'chosen' : '')} title="Filter tasks" aria-label="Filter tasks" onClick={() => setFilterOpen(!filterOpen)}><ListFilter size={17}/></button>
                {filterOpen && <div className="dropdown">{['all', ...categories].map(c => <button key={c} onClick={() => { setFilter(c); setFilterOpen(false); }}>{c === 'all' ? 'All categories' : c}{filter === c && <Check size={14}/>}</button>)}</div>}
              </div>
              <button className={'button secondary square ' + (sort ? 'chosen' : '')} title="Sort by due date" aria-label="Sort by due date" aria-pressed={sort} onClick={() => setSort(!sort)}><ArrowDownUp size={16}/></button>
              <button className="button primary" onClick={() => setModal({ type: 'task', status: 'todo' })}><Plus size={17}/> New task</button>
            </div>
          </div>
          <div className="board">
            {columns.map(c => <section key={c.id} className={'column ' + c.id} onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add('drag-over'); }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.classList.remove('drag-over'); }} onDrop={e => { e.preventDefault(); e.currentTarget.classList.remove('drag-over'); moveTask(e.dataTransfer.getData('text/plain'), c.id); }}>
              <div className="column-head"><span className="status-icon"><c.icon size={17}/></span><h3>{c.label}</h3><span className="count">{tasks.filter(t => t.status === c.id).length}</span>
                <button className="icon-button" aria-label={'Add task to ' + c.label} onClick={() => setModal({ type: 'task', status: c.id })}><Plus size={17}/></button>
              </div>
              <div className="cards">{tasks.filter(t => t.status === c.id).map(t => <article className="task-card" key={t.id} draggable onDragStart={e => { e.dataTransfer.setData('text/plain', t.id); e.dataTransfer.effectAllowed = 'move'; }} onClick={() => setModal({ type: 'task', task: t })} tabIndex={0} onKeyDown={e => { if (e.key === 'Enter') setModal({ type: 'task', task: t }); }}>
                <div className="card-top"><span className={'tag ' + t.category.toLowerCase()}>{t.category}</span><MoreHorizontal size={17} className="muted-icon"/></div>
                <h4>{t.title}</h4><p>{t.description || 'No description added.'}</p>
                <div className="card-footer"><span className="due"><CalendarDays size={14}/>{formatDate(t.due)}</span><Avatar member={member(t.assignee)} size="small"/></div>
              </article>)}</div>
              <button className="add-card" onClick={() => setModal({ type: 'task', status: c.id })}><Plus size={15}/> Add task</button>
            </section>)}
          </div>
        </>}
        {view === 'milestones' && <section className="panel-view">
          <div className="board-toolbar"><div><h2>Project milestones</h2><p>Track key dates and delivery progress.</p></div><button className="button primary" onClick={() => setModal({ type: 'milestone' })}><Plus size={17}/> New milestone</button></div>
          <div className="milestone-list">{project.milestones.map(m => {
            const linked = project.tasks.filter(t => t.milestoneId === m.id);
            const finished = linked.filter(t => t.status === 'done').length;
            return <article className="milestone-card" key={m.id}><div className="milestone-icon"><Flag size={20}/></div><div className="milestone-detail"><h3>{m.name}</h3><span className="due"><CalendarDays size={14}/>{formatDate(m.due)}</span>
              <div className="progress-track"><span style={{ width: (linked.length ? finished / linked.length * 100 : 0) + '%' }}/></div><small>{finished} of {linked.length} linked tasks complete</small></div>
              <button className={'button secondary ' + (m.completed ? 'completed' : '')} disabled={busy} onClick={() => mutate(base + '/milestones/' + m.id, 'PATCH', { completed: !m.completed }, 'Milestone updated')}>{m.completed ? <CheckCircle2 size={16}/> : <Circle size={16}/>} {m.completed ? 'Complete' : 'Mark complete'}</button>
              <button className="icon-button" aria-label={'Edit ' + m.name} onClick={() => setModal({ type: 'milestone', milestone: m })}><MoreHorizontal size={18}/></button>
            </article>;
          })}{!project.milestones.length && <p className="empty">No milestones yet. Add one to track a key delivery.</p>}</div>
        </section>}
        {view === 'activity' && <section className="panel-view"><div className="board-toolbar"><div><h2>Project activity</h2><p>Recent changes across the shared workspace.</p></div></div>
          <div className="activity-list">{project.activity.length ? project.activity.map(a => <div className="activity-row" key={a.id}><span className="milestone-icon"><Activity size={16}/></span><strong>{a.message}</strong><time>{formatDate(a.at)}</time></div>) : <p className="empty">Changes to tasks and milestones will appear here.</p>}</div>
        </section>}
        <div className="board-foot"><Radio size={14}/>{connected ? 'Live updates enabled' : 'Waiting for connection'}<span>·</span>{clients} {clients === 1 ? 'session' : 'sessions'} connected</div>
      </div>
    </main>
    {modal && <Editor key={modal.type + (modal.task?.id || modal.milestone?.id || '')} modal={modal} project={project} members={projectMembers} busy={busy} error={error} close={() => { setModal(null); setError(''); }}
      save={async (values) => {
        if (modal.type === 'project') { const p = await mutate('/projects', 'POST', values, 'Project created'); if (p) selectProject(p.id); }
        if (modal.type === 'member') await mutate(base + '/members', 'POST', { name: values.name }, 'Team member added');
        if (modal.type === 'task') await mutate(base + '/tasks' + (modal.task ? '/' + modal.task.id : ''), modal.task ? 'PATCH' : 'POST', values, 'Task saved');
        if (modal.type === 'milestone') await mutate(base + '/milestones' + (modal.milestone ? '/' + modal.milestone.id : ''), modal.milestone ? 'PATCH' : 'POST', values, 'Milestone saved');
      }}
      remove={() => mutate(base + '/tasks/' + modal.task.id, 'DELETE', null, 'Task removed')}/>}
    {toast && <div className="toast"><CheckCircle2 size={17}/>{toast}</div>}
  </div>;
}
function Editor({ modal, project, members, busy, error, close, save, remove }) {
  const initial = modal.task || modal.milestone || {};
  const [values, setValues] = useState({
    title: initial.title || '', name: initial.name || '', description: initial.description || '',
    status: initial.status || modal.status || 'todo', category: initial.category || 'Design',
    assignee: initial.assignee || '', due: initial.due || '', milestoneId: initial.milestoneId || ''
  });
  const [confirmRemove, setConfirmRemove] = useState(false);
  const field = key => ({ value: values[key], onChange: e => setValues(v => ({ ...v, [key]: e.target.value })) });
  const title = modal.type === 'task' ? (modal.task ? 'Edit task' : 'New task') :
    modal.type === 'milestone' ? (modal.milestone ? 'Edit milestone' : 'New milestone') :
    modal.type === 'share' ? 'Share project' : modal.type === 'member' ? 'Add team member' : 'New project';
  return <div className="overlay" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
    <section className="dialog" role="dialog" aria-modal="true" aria-label={title}>
      <div className="dialog-head"><h2>{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={close}><X size={20}/></button></div>
      {modal.type === 'share' ? <><p>Copy this link to share the project.</p><input readOnly value={modal.url} onFocus={e => e.target.select()}/><div className="dialog-actions"><button className="button primary" onClick={close}>Done</button></div></> :
      <form onSubmit={e => { e.preventDefault(); save(values); }}>
        {modal.type === 'task' ? <>
          <label>Task title<input autoFocus required placeholder="What needs to be done?" {...field('title')}/></label>
          <label>Description<textarea rows={3} placeholder="Add task details" {...field('description')}/></label>
          <div className="form-grid">
            <label>Status<select {...field('status')}>{columns.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></label>
            <label>Category<select {...field('category')}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
            <label>Assignee<select {...field('assignee')}><option value="">Unassigned</option>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
            <label>Due date<input type="date" {...field('due')}/></label>
          </div>
          <label>Milestone<select {...field('milestoneId')}><option value="">No milestone</option>{project.milestones.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
        </> : modal.type === 'member' ? <label>Member name<input autoFocus required placeholder="Enter full name" {...field('name')}/></label> : <>
          <label>{modal.type === 'project' ? 'Project name' : 'Milestone name'}<input autoFocus required {...field('name')} placeholder={modal.type === 'project' ? 'Enter project name' : 'Enter milestone name'}/></label>
          {modal.type === 'project' ? <label>Description<textarea rows={3} {...field('description')}/></label> : <label>Target date<input type="date" {...field('due')}/></label>}
        </>}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="dialog-actions">
          {modal.task && <button type="button" className="button danger" disabled={busy} onClick={() => confirmRemove ? remove() : setConfirmRemove(true)}>{confirmRemove ? 'Confirm removal' : 'Remove task'}</button>}
          <span className="spacer"/><button type="button" className="button secondary" onClick={close}>Cancel</button>
          <button className="button primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>}
    </section>
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
