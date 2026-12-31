# Mochi

Mochi is a small offline kitten for Windows. The app starts with a white Persian sitting on your desktop. Tap the cat to open a compact dropdown with care actions, notes, tasks and settings.

## Using the app

Extract the entire Windows x64 ZIP and open **Mochi.exe**. Leave the other files in the same folder. The local build is unsigned.

- Click, tap or right-click the kitten for the dropdown. Pick the heart for a paw wave and a meow. The speaker toggles sound.
- **Feed**, **Milk** and **Play** start short activities. **Walk** takes the cat a few steps from its resting spot and back. Both automatic and manual walks stay inside the small pet area.
- **Notes** and **To-do** open inside the dropdown. Add, edit or delete entries and undo the latest removal. The back arrow returns to the main options.
- Click the name or gear to choose a name and coat, turn off automatic strolls, or quit the app.
- Drag the cat to change its resting spot. Click away, tap the cat again or press Escape to dismiss the dropdown.

Names, preferences, notes and tasks are saved locally in the app profile. The browser preview has its own storage. No account, server or cloud sync is needed for the desktop app.

## Running from source

Use Node.js 24 LTS or later and npm. Run these commands from the project folder.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install the versions in the lockfile |
| `npm start` | Open the Electron desktop app on this computer |
| `npm run dev` | Start the browser preview at http://127.0.0.1:52742 |
| `npm test` | Exercise the compact dropdown, care, persistence, a full walk and dragging in an isolated Electron profile |
| `npm run build:win` | Create `dist/Mochi-Windows-x64.zip` with the Windows runtime and quick start guide |

The desktop test requires a graphical session. The Windows build script uses PowerShell on Windows and the zip utility on macOS or Linux. The first build downloads the matching Electron runtime. Build output is excluded from Git.

The [art notes](docs/art.md) describe the generated poses and scenery. The app renders discrete frames, including a six-frame walk cycle. [Nunito](app/assets/nunito-LICENSE.txt) is bundled under the SIL Open Font License.
