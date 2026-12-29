# InternSpace

InternSpace is a real-time project collaboration workspace for interns. Teams can organize tasks on a Kanban board, assign work to named members, track milestones and see changes as teammates make them.

## Features

- **Kanban board** — Create, edit, remove and drag tasks across To do, In progress, In review and Done.
- **Task details** — Set a description, category, assignee, due date and linked milestone.
- **Live collaboration** — Socket.IO broadcasts changes to connected browsers and displays the number of connected sessions.
- **Milestones** — Create and edit milestones, set target dates, mark them complete and view progress from linked tasks.
- **Projects** — Create projects, add named team members and copy a project link.
- **Activity** — View recent task, milestone and team changes.
- **Search and filtering** — Search task titles and descriptions, filter by category and sort by due date.
- **Responsive interface** — Use the board on desktop, tablet and mobile screens.
- **Persistence** — Changes are saved to a local JSON file on the server.

## Technology

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, CSS, Lucide icons |
| Backend | Node.js, Express |
| Real-time communication | Socket.IO |
| Storage | Local JSON file |
| Tests | Node.js test runner, HTTP and Socket.IO integration |

## Requirements

- Node.js 20.19+ or 22.12+ (or a newer supported version)
- npm, included with Node.js
- A modern browser

Check the installed versions in PowerShell:

```powershell
node --version
npm.cmd --version
```

## Run locally on Windows

Open PowerShell and enter the project folder. Replace the path if you cloned the project elsewhere.

```powershell
cd "C:\Collaborative Project Space"
npm.cmd install
npm.cmd run dev
```

Open **http://localhost:5173** in your browser. The development command starts both the Vite frontend and the Express server on port 3001. Keep the terminal open while using the app.

Press **Ctrl + C** in the terminal to stop both processes. On later runs, use `npm.cmd run dev` from the project folder.

### Try live collaboration

1. Open http://localhost:5173 in two browser tabs.
2. Drag a task into another column in the first tab.
3. Observe the task move in the second tab.
4. Open Milestones to create a target and link tasks to it through the task editor.

### Using the workspace

1. Select the plus beside Projects to create a project.
2. Select the team avatars to add a named member.
3. Select New task or Add task to create a card. Select a card to edit its details.
4. Drag a card to change its status, or change Status in the editor.
5. Open Milestones to manage target dates and completion. Linked task progress is calculated automatically.
6. Open Activity to see recent changes.
7. Select Share project to copy the current project URL.

For teammates on other devices, run the app on a host they can reach and share that host's URL. A localhost link refers to the device opening it. The production server can serve the frontend and API from the same address.

## Production build

```powershell
npm.cmd install
npm.cmd run build
npm.cmd start
```

Open **http://localhost:3001**. The Express server serves the built frontend from `dist/`. To use another port in PowerShell:

```powershell
$env:PORT = "4000"
npm.cmd start
```

Open http://localhost:4000 in that example. Close the terminal or remove the variable with `Remove-Item Env:PORT` when finished.

## Available commands

| Command | Purpose |
| --- | --- |
| `npm.cmd run dev` | Run frontend and backend together |
| `npm.cmd run dev:client` | Run the Vite frontend |
| `npm.cmd run dev:server` | Run the backend in watch mode |
| `npm.cmd run build` | Build the frontend into dist |
| `npm.cmd start` | Start the backend and serve the build when available |
| `npm.cmd test` | Run the integration test |

## Project structure

```text
intern-space/
├── src/
│   ├── main.jsx            React interface and live client
│   └── style.css           Responsive styles
├── server/
│   ├── index.js            HTTP server and Socket.IO
│   ├── app.js              Express routes and persistence
│   ├── seed.js             Example workspace data
│   └── data/               Local saved workspace, created on first change
├── tests/
│   └── workspace.test.js   API and live update integration test
├── index.html              Frontend entry page
├── vite.config.js          Vite configuration and development proxy
├── package.json            Scripts and dependencies
├── package-lock.json       Dependency lockfile
└── README.md               Project documentation
```

## API reference

All request bodies below use JSON with `Content-Type: application/json`. Replace IDs with values returned by the API.

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/workspace` | Read members and projects |
| POST | `/api/projects` | Create a project with name and optional description |
| POST | `/api/projects/:projectId/members` | Add a member using name |
| POST | `/api/projects/:projectId/tasks` | Create a task |
| PATCH | `/api/projects/:projectId/tasks/:taskId` | Update task fields |
| DELETE | `/api/projects/:projectId/tasks/:taskId` | Remove a task |
| POST | `/api/projects/:projectId/milestones` | Create a milestone |
| PATCH | `/api/projects/:projectId/milestones/:milestoneId` | Update a milestone |

### Task fields

| Field | Values |
| --- | --- |
| title | Required text |
| description | Optional text |
| status | `todo`, `progress`, `review`, `done` |
| category | Design, Research, Engineering or Planning in the interface |
| assignee | Project member ID or empty string |
| due | Date in YYYY-MM-DD format or empty string |
| milestoneId | Project milestone ID or empty string |

Example PowerShell requests:

```powershell
$workspace = Invoke-RestMethod "http://localhost:3001/api/workspace"
$projectId = $workspace.projects[0].id
$body = @{
  title = "Prepare demo"
  status = "todo"
  category = "Planning"
} | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "http://localhost:3001/api/projects/$projectId/tasks" -ContentType "application/json" -Body $body
```

Milestones accept `name`, `due` and, when updating, `completed` as a boolean. Invalid task details return HTTP 400. Unknown project, task or milestone IDs return HTTP 404.

## Real-time events

| Event | Payload |
| --- | --- |
| `workspace:changed` | Object containing projectId and action |
| `presence` | Number of connected sessions |

The frontend refreshes workspace data when it receives a change and when it reconnects.

## Data and limitations

The server begins with an example project and saves changes to `server/data/workspace.json`. This file is excluded from Git. Back it up if you need to preserve your local workspace. The server uses a local JSON file and is designed for a single server instance.

The app currently uses one shared workspace with named members and project links. It has no account sign-in or private project access. Choose an appropriate environment before sharing a running instance.

## Testing

```powershell
npm.cmd test
npm.cmd run build
```

The integration test exercises project creation, tasks, milestones, member addition and a Socket.IO change event using an isolated in-memory workspace.

## Troubleshooting

- **Node or npm is not recognized** — Install Node.js, then reopen PowerShell and check the versions.
- **Port already in use** — Stop the previous development terminal with Ctrl + C. If Vite selects another port, open the URL printed in the terminal.
- **Live sync is reconnecting** — Check that the backend is running and that the terminal shows the server listening on port 3001.
- **Changes disappear after restart** — Check that the server can write to `server/data/` and that you are running the same project folder.
- **A teammate cannot open a link** — Replace localhost with the reachable address of the host running the app.

## Publish to GitHub

Create an empty repository on GitHub without adding a README or other starter files. From this project folder, initialize Git, commit the files and add your repository URL as the origin:

```powershell
git init
git add .
git commit -m "Initial commit: InternSpace collaboration workspace"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Replace the example URL with the HTTPS URL of your GitHub repository. GitHub may open a browser for sign-in. The README and source files will be included in the commit. Dependencies, build output and local workspace data are excluded by `.gitignore`.

For subsequent changes:

```powershell
git add .
git commit -m "Describe your changes"
git push
```
