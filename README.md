# Mochi

Mochi is a little offline companion for Windows. Choose a white Persian or a ginger tabby, give your kitten a name, and keep a notebook and task list close by.

## Using the app

Extract the entire Windows x64 ZIP and open **Mochi.exe**. Leave the other files in the same folder. The local build is unsigned.

- Click the kitten to say hello. Click its name or the gear to choose its coat and set automatic walks.
- **Feed**, **Milk** and **Play** start short activities. **Walk** lets the cat take a few steps near its resting spot. Select **Stop** to end a walk early.
- **Notes** and **To-do** let you add, edit and remove entries. You can undo the most recent removal while the panel stays open.
- Click the monitor to pop the cat out over your desktop. Drag it anywhere in your work area. The cat stays inside its small floating window for both automatic strolls and manual walks. Right-click it for the action menu. Double-click it to go back to the desk.

Names, preferences, notes and tasks are saved locally in the app profile. The browser preview has its own storage. No accounts, server, or cloud sync are involved in the desktop app.

## Running from source

Use Node.js 24 LTS or later and npm. Run these commands from the project folder.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the versions in the lockfile |
| `npm start` | Open the Electron desktop app on this computer |
| `npm run dev` | Start the browser preview at http://127.0.0.1:52742 |
| `npm test` | Exercise care, persistence, window switching, a full walk and dragging in an isolated Electron profile |
| `npm run build:win` | Create `dist/Mochi-Windows-x64.zip` with the Windows runtime and quick start guide |

The desktop test requires a graphical session. The Windows build script uses PowerShell on Windows and the zip utility on macOS or Linux. The first build downloads the matching Electron runtime. Build output is excluded from Git.

The [art notes](docs/art.md) describe the generated poses and scenery. The app renders discrete frames, including a six-frame walk cycle. [Nunito](app/assets/nunito-LICENSE.txt) is bundled under the SIL Open Font License.
