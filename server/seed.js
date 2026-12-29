export const statuses = ['todo', 'progress', 'review', 'done'];
export function createSeed() {
  const date = (offset) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + offset);
    return d.toISOString().slice(0, 10);
  };
  const members = [
    { id: 'm1', name: 'Alex Morgan', initials: 'AM', color: 'lavender' },
    { id: 'm2', name: 'Jamie Chen', initials: 'JC', color: 'peach' },
    { id: 'm3', name: 'Sam Rivera', initials: 'SR', color: 'mint' },
    { id: 'm4', name: 'Taylor Kim', initials: 'TK', color: 'blue' }
  ];
  const milestones = [
    { id: 'ms1', name: 'Discovery & research', due: date(-3), completed: true },
    { id: 'ms2', name: 'Design handoff', due: date(5), completed: false },
    { id: 'ms3', name: 'MVP launch', due: date(19), completed: false }
  ];
  const rows = [
    ['Define onboarding flow', 'Map the first-time user journey and key touchpoints.', 'todo', 'Design', 'm1', 3, 'ms2'],
    ['Prepare user interview guide', 'Draft questions for the next round of interviews.', 'todo', 'Research', 'm2', 6, 'ms2'],
    ['Set up analytics events', 'Outline the events needed to measure activation.', 'todo', 'Engineering', 'm3', 9, 'ms3'],
    ['Build dashboard layout', 'Create the responsive dashboard shell and navigation.', 'progress', 'Engineering', 'm3', 2, 'ms2'],
    ['Create component library', 'Document reusable buttons, inputs and cards.', 'progress', 'Design', 'm4', 4, 'ms2'],
    ['Review wireframes', 'Gather feedback on the core product screens.', 'review', 'Design', 'm1', 1, 'ms2'],
    ['Validate research findings', 'Check themes against interview notes.', 'review', 'Research', 'm2', 3, 'ms2'],
    ['Project kickoff', 'Align on goals, roles and the project timeline.', 'done', 'Planning', 'm4', -6, 'ms1'],
    ['Compile competitor analysis', 'Summarize the landscape and opportunities.', 'done', 'Research', 'm2', -4, 'ms1']
  ];
  return {
    members,
    projects: [{
      id: 'atlas', name: 'Atlas Mobile App', description: 'A collaborative mobile experience for our next product launch.',
      memberIds: members.map(m => m.id), milestones,
      tasks: rows.map(([title, description, status, category, assignee, offset, milestoneId], i) => ({
        id: 't' + (i + 1), title, description, status, category, assignee, due: date(offset), milestoneId
      })),
      activity: []
    }]
  };
}
