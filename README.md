# Rex

Open your projects in [Rex](https://www.superlogical.com/rex) from Raycast.

**Search Projects** lists the git repos in your projects folders. Choosing one opens a new tab in the project's Rex session, and creates the session first if there isn't one. Projects that already have a session are listed first.

- **New Tab** (↵) opens a tab in the project and types your command into it, such as `claude` or `nvim`.
- **Go to Session** (⌘↵) switches to the session without a new tab.
- **New Shell Tab** (⌘T) opens a plain shell, when a command is set.

## How it finds things

- **Projects** are folders with a `.git` directory directly inside your projects folders. Git worktrees are left out. With no folders set, it uses whichever of `~/Code`, `~/Projects`, `~/Developer`, `~/dev`, `~/src`, `~/repos`, `~/git`, `~/GitHub` and `~/workspace` exist.
- **A project's session** is the session named after the project, or else a session whose terminals are all inside the project's folder. New sessions are named after the folder.
- **Other hosts**: projects on the machines in `rex hosts` are listed too, from the same folders on each machine. They open on that machine, shown in this Mac's Rex app.

## Setup

Rex must be running. To switch the Rex app to the project automatically, turn on **Remote Control** in Rex's Settings › General. Without it the tab still opens, and the extension brings Rex to the front.
