---
title: "Getting Started: Install and Run FFmate"
description: "Install FFmate on Windows, macOS, Linux, Docker or Kubernetes, start the server, open the Web UI and send a first FFmpeg task to the REST API."
---

# 🚀 Getting Started

Setting up FFmate is quick and straightforward. Follow these steps to get up and running in no time.

## Installing FFmpeg

FFmate relies on [FFmpeg](https://ffmpeg.org/) to handle all media processing behind the scenes. If you don’t have **FFmpeg** installed yet, no worries — just follow the steps below to get it set up on your system.

###  macOS

#### Installing FFmpeg via Homebrew

The easiest way to install FFmpeg on macOS is using [Homebrew](https://brew.sh):

```sh
brew install ffmpeg
```

Homebrew installs FFmpeg and adds it to your system path automatically, so FFmate can find it and start processing tasks right away.

#### Download and run the static build

If Homebrew isn’t your thing, you can also install FFmpeg manually by downloading a static build.

1. Go to [https://ffmpeg.org/download.html](https://ffmpeg.org/download.html) and click the **Apple** icon.

2. Choose a trusted static build provider like:
   - [evermeet.cx](https://evermeet.cx/ffmpeg/)
   - [Gyan.dev](https://www.gyan.dev/ffmpeg/builds/)

3. Download the build and unzip it. You’ll find an `ffmpeg` binary inside.

4. Move the binary to a directory in your system `PATH`, for example:

   ```sh
   sudo mv ~/Downloads/ffmpeg /usr/local/bin/
   sudo chmod +x /usr/local/bin/ffmpeg
   ```

5. The first time you run it, macOS may block it because it’s from an "unidentified developer"
   To allow it:

   * Open **System Settings → Privacy & Security**
   * Look for the FFmpeg block message and click **Allow Anyway**
   * Then run the binary again from your terminal

Once that's done, **FFmpeg** will be available system-wide, and FFmate will be able to use it automatically.

### 🖥️ Windows

#### Install via Windows Package Manager (winget)

If you're on Windows 10 or 11, you can install **FFmpeg** via the built-in package manager:

```powershell
winget install FFmpeg
```

This installs **FFmpeg** and automatically adds it to your system PATH, so FFmate can detect it and start processing tasks right away

#### Download and run the static build

Want full control? Here’s how to install FFmpeg manually with a static build

1. Download a build from one of these providers:
   - [Gyan.dev](https://www.gyan.dev/ffmpeg/builds/) offers static builds, for example `ffmpeg-release-essentials.zip`.
   - [Deckard FFmpeg](https://deckardplayer.com/ffmpeg/) is a Windows x64 build of FFmpeg 9.1 that opens, seeks and decodes MP4, MOV and MKV files much faster, especially ProRes, DNxHR, HEVC, H.264, AV1 and VP9. The biggest gains come when the GPU decodes the video, for example with `-hwaccel d3d11va` in the FFmate task command. Download the `win64-lgpl-shared.zip` file from its [GitHub releases](https://github.com/timsoret/deckard-ffmpeg/releases/latest). For more info, see the [deckard-ffmpeg repository on GitHub](https://github.com/timsoret/deckard-ffmpeg).

2. Extract the archive to a folder — for example: `C:\ffmpeg`.

3. Add `C:\ffmpeg\bin` to your system `PATH`:
   - Press `Win + S`, search for **Environment Variables**, and select **Edit the system environment variables**
   - In the **System Properties** window, click **Environment Variables…**
   - Under **System variables**, find and select the `Path` variable, then click **Edit**
   - Click **New** and enter: `C:\ffmpeg\bin`
   - Click **OK** to save and close all windows

4. Open a new terminal (Command Prompt or PowerShell) and verify the installation:

   ```cmd
   ffmpeg -version
   ```

Once installed and added to your path, **FFmpeg** will be available system-wide — and FFmate will be ready to use it automatically.

### 🐧 Linux

On Ubuntu or Debian-based systems:

```sh
sudo apt update
sudo apt install ffmpeg
```

### 🐳 Docker

Running FFmate with Docker or on Kubernetes?
FFmpeg is already included in the image, so there’s nothing else to install. Just run and go 🚀


> 💡 If FFmpeg is installed in a non-standard location, you can tell FFmate where to find it using the [`--ffmpeg`](/docs/flags.md#ffmpeg) flag.


## Downloading & Installing FFmate

FFmate is available for Windows, macOS, Linux, Docker and Kubernetes:

###  macOS via Homebrew
Install FFmate easily using Homebrew:

```bash
brew install ffmate
```

To update FFmate installed via Homebrew, run the following command:

```bash
brew update
brew upgrade ffmate
```

### 🖥️ Windows (Manual Download)
- [Windows – AMD64](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Windows_x86_64.zip)
- [Windows – ARM64](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Windows_arm64.zip)

The download is a `.zip` file. Unpack it first, and `ffmate` is inside.

###  macOS (Manual Download)
- [macOS – Apple Silicon (arm64)](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Darwin_arm64.tar.gz)
- [macOS – Intel (x86_64)](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Darwin_x86_64.tar.gz)

The download is a `.tar.gz` file. Unpack it first, and `ffmate` is inside.

### 🐧 Linux (Manual Download)
- [Linux – ARM64](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Linux_arm64.tar.gz)
- [Linux – x86_64](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Linux_x86_64.tar.gz)

The download is a `.tar.gz` file. Unpack it first, and `ffmate` is inside.

### 🐧 Linux via .deb or .rpm Package {#linux-packages}

FFmate is also available as a `.deb` package for Debian and Ubuntu and as an `.rpm` package for Fedora, RHEL and Rocky Linux. Download the package for your OS from [GitHub Releases](https://github.com/welovemedia/ffmate/releases) and install it. Replace `<version>` with the version you downloaded:

```sh
# Debian and Ubuntu
sudo apt install ./ffmate_<version>_amd64.deb
```

```sh
# Fedora, RHEL and Rocky Linux
sudo dnf install ./ffmate-<version>-1.x86_64.rpm
```

On ARM64, the files are `ffmate_<version>_arm64.deb` and `ffmate-<version>-1.aarch64.rpm`.

The package installs `ffmate` to `/usr/bin`, so `ffmate server` starts from any folder.

On Debian and Ubuntu, `apt install` installs FFmate and FFmpeg together. On Fedora, RHEL and Rocky Linux, `dnf install` installs FFmate and FFmpeg together if [RPM Fusion](https://rpmfusion.org/Configuration) is enabled.

To update FFmate to a newer release, download the new package and run the `apt install` or `dnf install` command above.

### 🐳 Docker
- [Run FFmate via Docker](https://github.com/welovemedia/ffmate/pkgs/container/ffmate)

### ☸️ Kubernetes
- [Install FFmate with the Helm chart](/docs/kubernetes.md)

## Running FFmate

You can run FFmate natively on Windows, macOS or Linux, in a Docker container, or on Kubernetes with the Helm chart. Pick whichever fits your environment.

### Windows

After downloading FFmate, open your terminal, navigate to the folder where you saved it, and start the server with:

```cmd
ffmate server
```

### macOS & Linux

After downloading FFmate, open your terminal, navigate to the folder where you saved it, and start the server with:

```sh
ffmate server
```

By default, FFmate runs on port `3000` and can be opened at **[http://localhost:3000](http://localhost:3000)**. Once it's ready, FFmate prints:

```
info ffmate version 2.4.0
info connecting to database
info ffmpeg binary found at '/usr/local/bin/ffmpeg'
info server started on port '3000' using driver 'sqlite3'
```

If port `3000` is already in use, FFmate stops with `failed to start ffmate server: … address already in use`. Start it on a different port with [`--port`](/docs/flags.md#port), for example `ffmate server --port 8080`.

To keep FFmate running in the background and start it with the computer, install it as a service with [`ffmate service install`](/docs/flags.md#service-command).

::: danger FFmate is reachable from your network by default
FFmate listens on **all network interfaces (`0.0.0.0`)**, not only `localhost`, and does **not** require a password. Anyone who can reach port `3000` on your machine can run commands on it through [pre/post-processing scripts](/docs/pre-post-processing.md).

* **Only using FFmate on this machine?** Start it with `ffmate server --host 127.0.0.1`.
* **Other machines need access?** Start it with `--basic-auth "username:password"`, and only allow those machines through your firewall.
* **Never** expose FFmate directly to the internet.

See [`--host`](/docs/flags.md#host) and [`--basic-auth`](/docs/flags.md#basic-auth) for details.
:::


> [!NOTE]
> FFmate requires `FFmpeg` to be installed on **Windows**, **macOS**, or **Linux**. Make sure `FFmpeg` is available in your system’s `PATH` before launching FFmate. If `FFmpeg` is installed in a custom location, use the [`--ffmpeg`](/docs/flags.md#ffmpeg) flag to specify its path.

### Running FFmate with Docker

FFmate is also available as a Docker image for `amd64` and `arm64`. The examples below pull it from GitHub Container Registry as `ghcr.io/welovemedia/ffmate:latest`.

The same image is on [Docker Hub](https://hub.docker.com/r/welovemedia/ffmate) as `welovemedia/ffmate:latest`, with the same tags.

The Docker image comes with [jellyfin-ffmpeg](https://github.com/jellyfin/jellyfin-ffmpeg), an FFmpeg build with extra codecs, and `ffprobe`. It also includes `bash`, `jq` and `curl` for [pre/post-processing scripts](/docs/pre-post-processing.md).

You can pull and run FFmate using Docker with a single command:

```sh
docker run -it --rm \
  -p 127.0.0.1:3000:3000 \
  -v $(pwd)/media:/media \
  ghcr.io/welovemedia/ffmate:latest
```

This starts FFmate with the Web UI at http://localhost:3000.

* `-p 127.0.0.1:3000:3000` makes FFmate reachable only from the computer Docker runs on.
* `-v $(pwd)/media:/media` gives FFmate a folder on your computer to read and write files in. FFmate runs inside a container, so it can't see your files by default. This connects a `media` folder, in the folder you run the command from, to `/media` inside the container. Docker creates the folder if it doesn't exist.

In tasks, presets and watchfolders, write paths the way FFmate sees them inside the container. Run the command from `~/projects`, and a task that writes `/media/output.mp4` saves the file as `~/projects/media/output.mp4` on your computer. To use another folder, change the part before the colon, for example `-v /Users/me/Videos:/media`.

::: warning Anyone who can reach the port can run commands in the container
Without `127.0.0.1`, as in `-p 3000:3000`, Docker publishes FFmate on every network interface of your Docker host, without a password. Since tasks can run [pre/post-processing scripts](/docs/pre-post-processing.md), anyone who can reach the port can run commands inside the container, which runs as `root` by default.

**Other machines need access?** Enable basic auth. The image has no environment variable for it, so override the start command:

```sh
docker run -it --rm \
  -p 3000:3000 \
  -v $(pwd)/ffmate-data:/app/db \
  ghcr.io/welovemedia/ffmate:latest \
  /app/ffmate server --database=/app/db/sqlite.db --basic-auth "USERNAME:PASSWORD"
```

**Run as a non-root user** with `--user 1000:1000` (or `user:` in Docker Compose). The image creates `/app/db` as `root`, so a non-root user can't write the database there. Mount a folder that user can write to:

```sh
docker run -it --rm --user 1000:1000 \
  -p 127.0.0.1:3000:3000 \
  -v $(pwd)/ffmate-data:/app/db \
  ghcr.io/welovemedia/ffmate:latest
```
:::

> [!NOTE]
> By default, data won't persist after the container stops.
> To preserve your database, map a local folder to `**/app/db**`.
> Example: `**-v $(pwd)/ffmate-data:/app/db**`.

### Optional Environment Variables

The Docker image supports these environment variables:

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | The port FFmate listens on inside the container. When changing it, change the `-p` mapping too. | `3000` |
| `DATABASE` | Path to the SQLite database, or a `postgresql://` URI for [clustering](/docs/clustering.md). | `/app/db/sqlite.db` |
| `MAX_CONCURRENT_TASKS` | Maximum number of FFmpeg tasks running at the same time. | `3` |
| `IDENTIFIER` | Name of this FFmate instance, shown in the Web UI and used in a cluster. | Container hostname |
| `DEBUGO` | Which log messages FFmate prints, e.g. `debug:?` for debug output or `*` for everything. See [Debugging](/docs/debugging.md). | `info:?,warn:?,error:?` |

Other flags, such as `--host`, `--labels` or `--basic-auth`, have no environment variable. To use them, override the start command as shown in the basic auth example above.

### Example

Run FFmate with debug logging and up to 5 tasks at the same time:

```sh
docker run -it --rm \
  -p 127.0.0.1:3000:3000 \
  -v $(pwd)/ffmate-data:/app/db \
  -e DEBUGO="debug:?" \
  -e MAX_CONCURRENT_TASKS=5 \
  ghcr.io/welovemedia/ffmate:latest
```

### Docker Compose

Prefer using Docker Compose? Here's a ready-to-use docker-compose.yml to get FFmate up and running quickly:

```yaml
services:
  ffmate:
    image: ghcr.io/welovemedia/ffmate:latest
    ports:
      - "127.0.0.1:3000:3000"
    volumes:
      - ./ffmate-data:/app/db
      - ./media:/media
    environment:
      - PORT=3000
      - DATABASE=/app/db/sqlite.db
      - MAX_CONCURRENT_TASKS=3
      - IDENTIFIER=ffmate-docker
```

Start FFmate using your `docker-compose.yml` file:

```sh
docker compose up -d
```

### Running FFmate on Kubernetes

The official Helm chart installs FFmate on any Kubernetes cluster:

```bash
helm repo add ffmate https://charts.welovemedia.io
helm install ffmate ffmate/ffmate -n ffmate --create-namespace
kubectl port-forward -n ffmate svc/ffmate 3000:3000
```

The Web UI is then at `http://127.0.0.1:3000/ui`. For basic auth, media volumes, PostgreSQL clusters and Ingress, see [Kubernetes](/docs/kubernetes.md).

## Submitting your first task

To submit a new transcoding task, make a `POST` request to the API:

```sh
curl -X POST http://localhost:3000/api/v1/tasks \
     -H "Content-Type: application/json" \
     -d '{
       "name": "My First Task",
       "command": "-y -f lavfi -i testsrc=duration=10:size=1280x720:rate=30 -c:v libx264 -preset fast -crf 23 ${OUTPUT_FILE}",
       "outputFile": "videos/output.mp4",
       "priority": 2
     }'
```

This task needs no video of your own: `testsrc` tells FFmpeg to create a 10-second test pattern. FFmate saves the result as `output.mp4` in a `videos` folder, inside the folder you started FFmate from. Running FFmate in Docker? Set `outputFile` to `/media/output.mp4`, and the file appears in the `media` folder on your computer.

To convert your own video, add `"inputFile": "/path/to/your/video.mov"` and replace `-f lavfi -i testsrc=duration=10:size=1280x720:rate=30` with `-i ${INPUT_FILE}`.

FFmate returns the new task with its `uuid`. Here are its main fields:

```json
{
  "uuid": "108814c4-41de-4ea2-80ff-5a81ce818d47",
  "name": "My First Task",
  "status": "QUEUED",
  "priority": 2,
  "progress": 0
}
```

### Monitoring the Task

Check the status of your task by making a `GET` request:

```sh
curl -X GET http://localhost:3000/api/v1/tasks/{uuid}
```

Replace `{uuid}` with the `uuid` from the response above. Once the task has finished, its `status` is `DONE_SUCCESSFUL` and `progress` is `100`:

```json
{
  "uuid": "108814c4-41de-4ea2-80ff-5a81ce818d47",
  "name": "My First Task",
  "status": "DONE_SUCCESSFUL",
  "progress": 100,
  "outputFile": {
    "raw": "videos/output.mp4",
    "resolved": "videos/output.mp4"
  }
}
```

If the task ends as `DONE_ERROR`, its `error` field holds FFmpeg's output, for example `Error opening input file` when the `inputFile` doesn't exist.

You can also follow the status and progress of tasks in the Web UI. See [Monitoring Tasks](/docs/web-ui.md#monitoring-tasks).

## Watchfolders

FFmate can automatically detect and process new files in a **watchfolder**.

To configure a watchfolder, make a `POST` request to the API:

```sh
curl -X POST http://localhost:3000/api/v1/watchfolders \
     -H "Content-Type: application/json" \
     -d '{
       "name": "My Watchfolder",
       "description": "Automatically processes new media files",
       "interval": 5,
       "growthChecks": 3,
       "preset": "cabfad2c-70d1-4df6-9267-f549a376301f",
       "path": "/path/to/watchfolder",
       "filter": {
         "extensions": {
           "include": ["mp4", "mov"],
           "exclude": ["tmp", "log"]
         }
       }
     }'
```

Replace the value of `preset` with the `uuid` of one of your [presets](/docs/presets.md) and `path` with a folder on your machine. In Docker, use a folder inside the container, for example `/media/watch`.

Once configured, any new file matching the criteria will be automatically processed when added to the watchfolder.

To configure a watchfolder in the Web UI instead, see [Creating a Watchfolder](/docs/web-ui.md#creating-a-watchfolder).

## Real-Time updates with Webhook notifications

FFmate can notify external systems about task progress, completion, or failure using webhooks.

To configure a webhook, make a `POST` request to the API:

```sh
curl -X POST http://localhost:3000/api/v1/webhooks \
     -H "Content-Type: application/json" \
     -d '{
       "event": "task.created",
       "url": "https://myserver.com/ffmate/webhook.create"
     }'
```

FFmate will send a `POST` request to the specified URL when the event occurs.

FFmate sends webhook notifications for tasks, batches, presets and watchfolders. Other applications can react to them right away, for example to keep their data in sync or start the next step of a workflow. See [Webhooks](/docs/webhooks.md).

## Updating FFmate

Keeping FFmate up to date ensures you have the latest features, bug fixes, and performance improvements.

### Update FFmate via CLI

To update FFmate to the latest version, run the following command in your terminal:

```sh
ffmate update
```

This command will check for the latest release and install the update automatically.

If FFmate was installed with Homebrew or a `.deb` or `.rpm` package, `ffmate update` only prints the newer version. Update it with Homebrew or by installing the newer package instead.

### Update FFmate in Docker

Pull the newest image and start the container again:

```sh
docker pull ghcr.io/welovemedia/ffmate:latest
```

With Docker Compose, run `docker compose pull && docker compose up -d`.

### Update FFmate on Kubernetes

If you installed FFmate with the Helm chart, update the chart repository and upgrade the release:

```bash
helm repo update
helm upgrade ffmate ffmate/ffmate -n ffmate -f ffmate-values.yaml
```

### Verify the Installed Version

After updating, confirm which version is installed:

```sh
ffmate version
```

FFmate prints the version, for example:

```
version: 2.4.0
```

## Next Steps

- [Tasks](/docs/tasks.md) – How tasks work, and how to cancel, restart and batch them.
- [Presets](/docs/presets.md) – Save a command once and reuse it in every task.
- [Watchfolders](/docs/watchfolder.md) – Create a task for every new file in a folder.
- [Wildcards](/docs/wildcards.md) – Build output paths from the input file name, the date or metadata.
- [Web UI](/docs/web-ui.md) – Follow and manage tasks, presets and watchfolders in the browser.
