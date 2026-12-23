# NHS App Locker

NHS App Locker covers Visual Studio Code windows on Windows x64 with a password screen. Use it to keep code out of view when stepping away or resuming your laptop. One password unlocks all covered windows together.

> **Privacy limits**  
> This app draws a screen over VS Code. It cannot prevent someone from exiting the locker, opening files elsewhere, or viewing previews. Content may appear briefly before the screen loads. Use Windows account controls to protect access to the computer.

## Install on another Windows PC

### Run from GitHub source

Install [Node.js for Windows x64](https://nodejs.org/en/download) with npm (Node.js 22.12.0 or later), [Git for Windows](https://git-scm.com/download/win), and [VS Code](https://code.visualstudio.com/download). The first launch needs internet access to download Electron.

In GitHub, select **Code > HTTPS** and copy the repository URL. Open PowerShell in a folder where you keep projects. Replace the example URL below with the one you copied. The final argument names the local folder.

```powershell
git clone https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git NHS-App-Locker
cd NHS-App-Locker
npm.cmd ci
npm.cmd start
```

Without Git, choose **Code > Download ZIP**, extract the archive and open PowerShell in the folder containing package.json. Run the two npm commands above.

Keep the terminal open while running from source. On later launches, run `npm.cmd start` in the same folder. To update a Git clone, exit the locker, run `git pull --ff-only` and `npm.cmd ci`, then start it again.

### Run a packaged Windows release

If the maintainer provides a Windows x64 application ZIP under **Releases**, download that asset and extract the entire folder. Run **NHS App Locker.exe**. Keep the executable, DLLs and resources together. This version includes its runtime and needs no separate Node.js installation. GitHub's automatic **Source code (zip)** requires the source setup above.

## First use

1. Create a separate password of at least eight characters, confirm it and select **Save password**. Each computer has its own settings.
2. Open the standard desktop edition of VS Code. Check the window count on the locker dashboard.
3. Select **Lock now**. Enter the password on the cover and choose **Unlock**.
4. Enable the options you want. Close the dashboard with **X** to keep the locker running in the system tray. Click the tray icon to reopen it.

| Setting | Behavior |
| --- | --- |
| Lock on minimize | Minimizing a detected window locks all monitored windows. Switching apps alone does not trigger it. |
| Lock new VS Code windows | Opening a new window locks all monitored windows. Windows already open when the locker starts also trigger it. |
| Lock on Sleep & Resume | Requests a lock when Windows suspends or resumes while the locker is running. |
| Start locker with Windows | Starts the locker at sign-in. Use this with the packaged app. The development launcher may open Electron without the project path. |

Use **Change password** while unlocked. To stop monitoring, right-click the tray icon and choose **Exit and remove covers**. Disable startup before moving a packaged installation.

## Troubleshooting and recovery

- **No cover appears** - Check that the locker is running and the dashboard detects a window. Enable **Lock new VS Code windows** to lock on launch. The monitor looks for Code.exe. Alternate builds and elevated windows may not be detected.
- **Need to exit** - Use **Emergency exit** or press **Ctrl + Alt + Shift + F12** if the shortcut registered. Exiting removes all covers.
- **Forgot your password** - Exit the locker completely. Press **Win + R**, enter `%APPDATA%\NHS App Locker` and rename `settings.json` to `settings.backup`. Restart the locker and set a new password. This resets local locker preferences.
- **Dependencies fail to install** - Check `node --version` and run `npm.cmd ci` from the folder containing package-lock.json. Install dependencies locally on the target PC.

## How it works

Electron hosts the dashboard and cover windows. Every 150 ms, Koffi calls Windows APIs to detect VS Code windows and track their position. Node.js stores a random salt and scrypt password hash with local preferences. Keep the settings file private.

| File | Responsibility |
| --- | --- |
| main.js | Monitoring, password checks, power events and tray controls |
| windows.js | Windows API bindings and overlay placement |
| preload.js | Communication between the UI and Electron |
| index.html and ui.js | Dashboard, cover screen, styling and interactions |
| package.json and package-lock.json | Launch command and pinned dependencies |

### Run the self-test

Exit other locker instances first. In a development checkout, run the following commands.

```powershell
npm.cmd start -- --self-test
Get-Content result.txt
```

The test opens temporary windows and checks password handling, minimizing, reopening and simulated power events. A successful run writes `PASS SLEEP AND RESUME`. Test an actual laptop sleep cycle separately.

### Publish the source

Use a separate working copy with package.json at the repository root. Commit the source files listed above, README.md and .gitignore. Exclude node_modules, local settings, logs and runtime binaries. Keep packaged Windows downloads separate as release assets.
