---
title: "FFmate FAQ"
description: "Answers to common FFmate questions about installing, Docker, Kubernetes, tasks, presets, watchfolders, webhooks, API keys, the MCP server, backups, clustering and security."
---

# FFmate FAQ

## Getting Started

<details>
<summary>What is FFmate?</summary>

FFmate is an automation layer built on top of FFmpeg to simplify media transcoding workflows.

Learn more → [What is FFmate?](/docs/what-is-ffmate)
</details>

<details>
<summary>What platforms does FFmate support?</summary>

FFmate runs on Windows, macOS, Linux, Docker and Kubernetes.

Learn more → [Downloading & Installing FFmate](/docs/getting-started#downloading-installing-ffmate)
</details>

<details>
<summary>How do I install FFmate on macOS?</summary>

The quickest path is Homebrew:

```bash
brew install ffmate
```
Learn more → [Downloading & Installing FFmate](/docs/getting-started#downloading-installing-ffmate)
</details>

<details>
<summary>Does FFmate need FFmpeg to be installed?</summary>

Yes. FFmate runs every task with FFmpeg. By default, it looks for `ffmpeg` in the system `PATH`. If FFmpeg isn't found, FFmate still starts, but tasks stay `QUEUED`. FFmate checks again every 10 seconds and starts processing as soon as FFmpeg is available.

The Docker image already includes FFmpeg.

Learn more → [Installing FFmpeg](/docs/getting-started#installing-ffmpeg)
</details>

<details>
<summary>What port does FFmate run on, and how do I change it?</summary>

FFmate's API and Web UI listen on port 3000 by default. Add `--port <number>` when you start the server, e.g. `ffmate server --port 8080`. In Docker, set the `PORT` environment variable and change the `-p` port mapping to match.

Learn more → [`--port`](/docs/flags#port)
</details>

<details>
<summary>How do I point FFmate to a custom FFmpeg binary?</summary>

Use `--ffmpeg "/full/path/to/ffmpeg"` when launching `ffmate server`. FFmate will call that binary for every task.

Learn more → [`--ffmpeg`](/docs/flags#ffmpeg)
</details>

<details>
<summary>How do I stop FFmate from opening the Web UI on startup?</summary>

Start the server with `--no-ui`. The Web UI is still available at `http://localhost:3000/ui`; FFmate just doesn't open it in the browser. In Docker, FFmate never opens a browser.

Learn more → [`--no-ui`](/docs/flags#no-ui)
</details>

<details>
<summary>How do I run FFmate in the background and start it with the computer?</summary>

Install it as a service with `sudo ffmate service install --start`. To use another port or database, add `--` and then the flags of `ffmate server`, for example `sudo ffmate service install --start -- --port 8080`.

Learn more → [Service Command](/docs/flags#service-command)
</details>

<details>
<summary>Where does FFmate store its data?</summary>

In a SQLite database. By default it's created at:

* Windows: `%APPDATA%\ffmate\db.sql`
* macOS/Linux: `~/.ffmate/db.sqlite`
* Docker: `/app/db/sqlite.db`
* Kubernetes with the Helm chart: `/app/db/sqlite.db` on a persistent volume

Use `--database` to choose another file, or a `postgresql://` URI to run several FFmate instances as a [cluster](/docs/clustering).

Learn more → [`--database`](/docs/flags#database)
</details>

## Docker

<details>
<summary>How does FFmate in Docker reach my media files?</summary>

Mount the folders into the container with `-v`, then use the paths inside the container in tasks, presets and watchfolders. For example, with `-v /mnt/media:/media`, the file `/mnt/media/in.mov` on the host is `/media/in.mov` for FFmate:

```json
{ "inputFile": "/media/in.mov", "outputFile": "/media/out/in.mp4" }
```

A path on the host, such as `/mnt/media/in.mov`, doesn't exist inside the container, and the task fails.

Learn more → [Running FFmate with Docker](/docs/getting-started#running-ffmate-with-docker)
</details>

<details>
<summary>How do I keep tasks and presets when the container is recreated?</summary>

Mount a folder on the host to `/app/db`, where FFmate keeps its database, e.g. `-v $(pwd)/ffmate-data:/app/db`. Without it, all tasks, presets, watchfolders and webhooks are gone when the container is removed.

Learn more → [Running FFmate with Docker](/docs/getting-started#running-ffmate-with-docker)
</details>

<details>
<summary>How do I use <code>--labels</code>, <code>--host</code> or <code>--basic-auth</code> in Docker?</summary>

These flags have no environment variable. Add them by replacing the container's start command. The replaced command doesn't read the image's environment variables, so pass `--database` as well, otherwise FFmate doesn't use the database in `/app/db`:

```sh
docker run -it --rm -p 127.0.0.1:3000:3000 -v $(pwd)/ffmate-data:/app/db \
  ghcr.io/welovemedia/ffmate:latest \
  /app/ffmate server --database=/app/db/sqlite.db --labels=gpu
```

Learn more → [Optional Environment Variables](/docs/getting-started#optional-environment-variables)
</details>

<details>
<summary>Which tools can scripts use in the Docker image?</summary>

Besides FFmpeg and `ffprobe`, the image includes `bash`, `jq` and `curl`. A [pre- or post-processing script](/docs/pre-post-processing) can use them, for example to read a JSON sidecar or to call an API when a task is done.

Learn more → [Running FFmate with Docker](/docs/getting-started#running-ffmate-with-docker)
</details>

## Kubernetes

<details>
<summary>How do I run FFmate on Kubernetes?</summary>

Install the official Helm chart:

```bash
helm repo add ffmate https://charts.welovemedia.io
helm install ffmate ffmate/ffmate -n ffmate --create-namespace
```

It starts one FFmate instance. Your tasks, presets, watchfolders and webhooks are saved on a persistent volume in your cluster, so they're still there after a restart.

Learn more → [Kubernetes](/docs/kubernetes)
</details>

<details>
<summary>How do I set <code>--labels</code>, <code>--basic-auth</code> or other flags with the Helm chart?</summary>

Server flags are set in the chart's values, under `ffmate`. For example, `ffmate.labels: [gpu]` sets `--labels`. For basic auth, store the username and password in a Kubernetes secret and add the secret's name to `ffmate.basicAuth.existingSecret`.

Learn more → [Settings Reference](/docs/kubernetes#settings-reference)
</details>

<details>
<summary>Can I run several FFmate instances on Kubernetes?</summary>

Yes. All FFmate instances share one PostgreSQL database. Store the PostgreSQL URL in a Kubernetes secret, add the secret's name to `externalDatabase.existingSecret`, and set `replicaCount` above `1` or turn on autoscaling.

Learn more → [Running a Cluster](/docs/kubernetes#running-a-cluster)
</details>

## Security

<details>
<summary>Is it safe to make FFmate reachable from the network?</summary>

Yes, once it is protected with `--basic-auth`. By default, FFmate listens on all network interfaces (`0.0.0.0`) and has no password. Anyone who can reach its port can create tasks and presets, and their [pre- and post-processing scripts](/docs/pre-post-processing) can run any command on the computer FFmate runs on.

* To keep FFmate on the local machine, start it with `--host 127.0.0.1`.
* To share it on a network, start it with `--basic-auth` and limit access with a firewall.
* Run FFmate as a user without admin or `root` rights.

Learn more → [`--host`](/docs/flags#host) and [`--basic-auth`](/docs/flags#basic-auth)
</details>

<details>
<summary>How do I protect FFmate with a username and password?</summary>

Start the server with `--basic-auth`, e.g. `ffmate server --basic-auth="admin:secret"`. The API, the Web UI and `/metrics` then need the username and password. `/health`, `/api/v1/version` and the Swagger UI stay open. The browser asks for them when opening the Web UI. Scripts and applications can use an [API key](/docs/api-keys.md) instead of basic auth.

Learn more → [`--basic-auth`](/docs/flags#basic-auth)
</details>

<details>
<summary>How do I let a script or application call the API without the username and password?</summary>

Create an API key and send it in the `X-API-Key` header, e.g. `curl -H 'X-API-Key: YOUR_API_KEY' http://localhost:3000/api/v1/tasks`. API keys are created on the API keys page of the Web UI or with `POST /api/v1/apikeys`. They only work on an FFmate instance started with `--basic-auth`.

Learn more → [API Keys](/docs/api-keys)
</details>

<details>
<summary>What is the difference between an API key with read access and one with write access?</summary>

An API key with `read` access can list and view tasks, presets, watchfolders and webhooks. Creating, changing, canceling, restarting or deleting them needs an API key with `write` access. For example, a monitoring dashboard gets `read` access and a render farm scheduler gets `write` access.

Learn more → [Access Levels](/docs/api-keys#access-levels)
</details>

<details>
<summary>What do I do when an API key is lost or leaked?</summary>

Rotate it. FFmate returns a new key, and the previous key stops working at once. The API key keeps its name and access level. FFmate shows the full key only when an API key is created or rotated, so a lost key can't be shown again.

Learn more → [Rotating an API Key](/docs/api-keys#rotating-an-api-key)
</details>

<details>
<summary>How do I use HTTPS?</summary>

FFmate itself only serves HTTP. For HTTPS, put a reverse proxy such as Caddy, nginx or Traefik in front of it, and start FFmate with `--host 127.0.0.1` so it can only be reached through the proxy. The proxy must allow WebSocket connections, which the Web UI uses for live updates.

Learn more → [`--host`](/docs/flags#host)
</details>

<details>
<summary>Can FFmate sign webhook requests?</summary>

No. FFmate doesn't sign webhook requests or add a secret to them. To let the receiver check that a request comes from FFmate, put a username and password in the webhook URL, e.g. `https://ffmate:<secret>@hooks.example.com/ffmate`. FFmate then sends them as basic auth with every request. Anyone who can view webhooks in FFmate, for example with an API key with read access, can see this password.

Learn more → [Webhooks](/docs/webhooks)
</details>

## AI Assistants and Agents

<details>
<summary>Can I use FFmate from an AI assistant such as Claude?</summary>

Yes. FFmate has a Model Context Protocol (MCP) server that lets AI agents and assistants create tasks, follow their progress and manage presets, watchfolders and webhooks. It offers 35 tools, for example `createTask` and `listTasks`, and prompts, for example to find out why a task failed.

Learn more → [MCP Server](/docs/mcp)
</details>

<details>
<summary>How do I connect an AI application to FFmate?</summary>

For AI agents that support MCP bundles, like [Claude Desktop](https://claude.com/download), install the `.mcpb` file that comes with each FFmate release. For the other AI agents, start the MCP server with `ffmate mcp stdio --server=http://localhost:3000`, or start it with `ffmate mcp http --server=http://localhost:3000` and connect over HTTP. In all three cases an FFmate instance must already be running.

Learn more → [Connecting with stdio](/docs/mcp#connecting-with-stdio) and [Connecting over HTTP](/docs/mcp#connecting-over-http)
</details>

<details>
<summary>Does the MCP server work when FFmate runs with a username and password?</summary>

Yes. The MCP server passes on basic auth credentials or an [API key](/docs/api-keys). With `ffmate mcp stdio`, set either of them with [`--basic-auth`](/docs/flags#mcp-basic-auth), for example `--basic-auth=<api-key>`. With `ffmate mcp http`, the AI agent sends them with each request. An AI agent that should only read gets an API key with `read` access.

Learn more → [MCP Server](/docs/mcp)
</details>

## Tasks

<details>
<summary>How do I create a transcoding task via the API?</summary>

Send a `POST` to `/api/v1/tasks` with at least a `name`, plus a `command` or a `preset`. Example:

```bash
curl -X POST http://localhost:3000/api/v1/tasks \
  -H "Content-Type: application/json" \
  -d '{
        "name": "Convert input.mp4",
        "command": "-y -i ${INPUT_FILE} -c:v libx264 -crf 23 ${OUTPUT_FILE}",
        "inputFile": "/videos/input.mp4",
        "outputFile": "/videos/output.mp4",
        "priority": 50
      }'
```

FFmate queues the task, returns it with its `uuid`, and fires a `task.created` webhook.

Learn more → [Creating a Task](/docs/tasks#creating-a-task)
</details>

<details>
<summary>How can I monitor the status of a task?</summary>

`GET /api/v1/tasks/{uuid}` returns a JSON payload including `status`, `progress`, and timestamps. 
You can also check the Web UI’s *Tasks* tab for live updates.

Learn more → [Monitoring a Task](/docs/tasks#monitoring-a-task)
</details>

<details>
<summary>Why did my task fail, and where do I see the error?</summary>

Open the task in the Web UI, or get it with `GET /api/v1/tasks/{uuid}`. Its `error` field says why it failed:

* When FFmpeg fails, it holds FFmpeg's output. The reason is in the last lines, for example `Error opening input files: No such file or directory`.
* When a pre- or post-processing script fails, it starts with `PreProcessing failed:` or `PostProcessing failed:`, followed by what the script printed and its exit code.

Learn more → [Monitoring a Task](/docs/tasks#monitoring-a-task)
</details>

<details>
<summary>Why does my webhook get so many <code>task.updated</code> events?</summary>

While FFmpeg runs, FFmate saves the task's progress every second, and every save fires a `task.updated` webhook. For fewer events, add `-stats_period` with the number of seconds to the task's or preset's `command`. For an update every 5 seconds:

```json
{ "command": "-y -i ${INPUT_FILE} -c:v libx264 -stats_period 5 ${OUTPUT_FILE}" }
```

The task's progress then also updates only every 5 seconds.

Learn more → [Webhooks](/docs/webhooks)
</details>

<details>
<summary>Why does my task stay in QUEUED?</summary>

The most common reasons:

* FFmate can't find FFmpeg. Check the startup log, and set the path with `--ffmpeg` if needed.
* FFmate is already running as many tasks as [`--max-concurrent-tasks`](/docs/flags#max-concurrent-tasks) allows. The task starts when one of them finishes.
* The task has [labels](/docs/tasks#task-properties), but no FFmate instance has a matching label. An FFmate instance without labels never picks up a task with labels.
* Other queued tasks have a higher [`priority`](/docs/tasks#task-properties). FFmate runs them first.

Learn more → [Tasks](/docs/tasks)
</details>

<details>
<summary>In what order does FFmate run queued tasks?</summary>

The task with the highest `priority` runs first, e.g. `100` before `10`. Tasks with the same priority run in the order they were created. A task without its own `priority` inherits the priority of its preset.

Learn more → [Task Properties](/docs/tasks#task-properties)
</details>

<details>
<summary>How do I cancel a running task?</summary>

`PATCH /api/v1/tasks/{uuid}/cancel` marks a queued or running task `DONE_CANCELED` right away. FFmate stops a running FFmpeg command or [pre- or post-processing script](/docs/pre-post-processing).
The Web UI offers a one-click "Cancel" button too.

Learn more → [Canceling a Task](/docs/tasks#canceling-a-task)
</details>

<details>
<summary>How do I restart a failed task?</summary>

`PATCH /api/v1/tasks/{uuid}/restart` resets the task to `QUEUED`, clears its error, progress and retry count, and puts it back in the processing queue. A task that is still being processed has to be canceled first.

Learn more → [Restarting a Task](/docs/tasks#restarting-a-task)
</details>

<details>
<summary>Can FFmate retry failed tasks automatically?</summary>

Yes. Set `retries` on the task or its preset, e.g. `"retries": 2`. If the task fails, FFmate puts it back into `QUEUED` after 3 seconds, up to that many times. Canceled tasks are not retried.

Learn more → [Task Properties](/docs/tasks#task-properties)
</details>

<details>
<summary>What happens to running tasks when FFmate stops or crashes?</summary>

When FFmate starts again, it sets its tasks in `PRE_PROCESSING`, `RUNNING` or `POST_PROCESSING` to `DONE_ERROR` with the error `client disconnected during execution`. In a [cluster](/docs/clustering), the other FFmate instances do this after about 60 seconds. A task with `retries` left goes back into the queue. Restart the others to run them again.

With SQLite, this step can fail with `failed to clean up running tasks on startup: database is locked`. The tasks then stay `RUNNING`, but FFmpeg isn't running. Cancel them, then restart or delete them.

Learn more → [Clustering](/docs/clustering)
</details>

<details>
<summary>How do I submit a batch of tasks?</summary>

POST to `/api/v1/batches` with the tasks in a `tasks` array: `{"tasks": [ … ]}`. FFmate assigns a shared `batch` ID so you can track them as a group while each task still runs independently. When every task of the batch has ended, FFmate sends a [`batch.finished`](/docs/webhooks#batch-events) webhook.

Learn more → [Submitting Multiple Tasks as a Batch](/docs/tasks#submitting-multiple-tasks-as-a-batch)
</details>

<details>
<summary>Can one task run several FFmpeg commands, e.g. for two-pass encoding?</summary>

Yes. Chain the commands with `&&` and start every command after an `&&` with the `${FFMPEG}` wildcard:

```
-y -i ${INPUT_FILE} -c:v libx264 -b:v 2M -pass 1 -f null /dev/null && ${FFMPEG} -y -i ${INPUT_FILE} -c:v libx264 -b:v 2M -pass 2 ${OUTPUT_FILE}
```

Learn more → [Task Properties](/docs/tasks#task-properties)
</details>

<details>
<summary>Why don't pipes or redirects work in my command or script?</summary>

FFmate runs commands and scripts directly, not through a shell. Shell features such as pipes (`|`), redirects (`>`) or `$VARIABLES` don't work. To use them, put them inside a script and call that script.

Learn more → [Pre and Post Processing](/docs/pre-post-processing)
</details>

<details>
<summary>How do I run tasks only on certain FFmate instances, e.g. ones with a GPU?</summary>

Give those FFmate instances a label with `--labels`, e.g. `ffmate server --labels="gpu"`, and add the same label to the tasks or presets: `"labels": ["gpu"]`. Tasks with labels only run on FFmate instances with a matching label. Tasks without labels run on any FFmate instance. The labels of tasks and presets can use `*` as a wildcard: `gpu-*` matches an FFmate instance labelled `gpu-nvidia`.

Learn more → [`--labels`](/docs/flags#labels)
</details>

<details>
<summary>Can FFmate return the output file through the API?</summary>

No. The API returns information about the task, not files. FFmate saves the output at the task's `outputFile` path on the computer it runs on. To deliver the file somewhere else, for example to cloud storage, upload it with a [post-processing script](/docs/pre-post-processing).

Learn more → [Pre and Post Processing](/docs/pre-post-processing)
</details>

<details>
<summary>Does FFmate create the output folder?</summary>

Yes. If the folder in `outputFile` doesn't exist yet, FFmate creates it, including any missing parent folders. For example, `/output/2026/december/clip.mp4` works even when only `/output` exists.

Learn more → [Task Properties](/docs/tasks#task-properties)
</details>

## Presets, Wildcards and Scripts

<details>
<summary>How do I use presets to simplify recurring tasks?</summary>

Create a preset once, in the Web UI or with `/api/v1/presets`, then reference its `uuid` in future tasks or watchfolders using `"preset": "{uuid}"`. The command and settings are then managed in one place. With a `preset`, FFmate always takes the command from the preset, and the task's own `command` is ignored. See [Using a Preset](/docs/tasks#using-a-preset).

Learn more → [Presets](/docs/presets)
</details>

<details>
<summary>How can I use wildcards to include timestamps in output file names?</summary>

Embed placeholders like `${TIMESTAMP_SECONDS}` inside your `outputFile` or preset path. FFmate expands them at runtime so `clip_${TIMESTAMP_SECONDS}.mp4` becomes `clip_1717065600.mp4`.

Learn more → [Wildcards](/docs/wildcards)
</details>

<details>
<summary>How do I run a custom script before or after transcoding?</summary>

Add a `preProcessing` or `postProcessing` when creating a task or preset:

```json
"preProcessing": { "scriptPath": "/scripts/prepare.sh" },
"postProcessing": { "scriptPath": "/scripts/cleanup.sh" }
```

FFmate runs the script before or after FFmpeg. Add a `sidecarPath` to have FFmate write a JSON file with all task details that the script can read.

Learn more → [Pre and Post Processing](/docs/pre-post-processing)
</details>

## Watchfolders

<details>
<summary>How do I create a watchfolder that processes only .mov files?</summary>

Add this `filter` to the watchfolder:

```json
"filter": { "extensions": { "include": ["mov"] } }
```

Learn more → [Creating a Watchfolder](/docs/watchfolder#creating-a-watchfolder)
</details>

<details>
<summary>How does FFmate ensure a file is fully copied before processing?</summary>

Each detected file passes through **growth checks**: FFmate compares the file size across `growthChecks` successive scans. Only when the size remains constant does the task start. This way, FFmate never starts a task on a half-copied file.

Learn more → [How Watchfolders Work](/docs/watchfolder#how-watchfolders-work)
</details>

<details>
<summary>Does a watchfolder scan subfolders, and can the output keep the folder structure?</summary>

Yes to both. FFmate picks up new files in every subfolder of the watchfolder. To recreate the same folders in the output, put `${METADATA_ffmate.watchfolder.relativeDir}` in the preset's `outputFile`:

```json
{ "outputFile": "/media/output/${METADATA_ffmate.watchfolder.relativeDir}/${INPUT_FILE_BASENAME}.mp4" }
```

For a watchfolder at `/media/incoming`, the file `/media/incoming/shows/ep1.mov` is then saved as `/media/output/shows/ep1.mp4`.

Learn more → [Task Metadata](/docs/wildcards#task-metadata)
</details>

<details>
<summary>Why does my watchfolder keep processing its own output?</summary>

The output is saved inside the watchfolder. Because FFmate scans every subfolder too, it finds each output file as a new file and creates another task for it: `clip.mp4`, then `clip_out.mp4`, then `clip_out_out.mp4`, and so on. Save the output to a folder outside the watchfolder, for example `/media/output` for a watchfolder at `/media/incoming`.

Learn more → [Watchfolders](/docs/watchfolder)
</details>

<details>
<summary>Why wasn't a file in my watchfolder picked up?</summary>

Check these:

* A `.lock` file for it, e.g. `movie.mp4.lock` for `movie.mp4`, exists next to it, so FFmate has already processed it.
* The file name starts with `.`. Hidden files are skipped.
* The file's extension doesn't pass the watchfolder's `filter`.
* The file is still growing, or the `growthChecks` scans haven't finished yet.
* The watchfolder is `suspended`.
* FFmate can't write to the folder. The watchfolder's `error` then says `the watchfolder must be writable`.
* The watchfolder has `labels`, and no FFmate instance has a matching label.

Learn more → [Watchfolders](/docs/watchfolder)
</details>

<details>
<summary>Why are there <code>.lock</code> files in my watchfolder?</summary>

FFmate creates an empty `.lock` file next to every file it has picked up, e.g. `movie.mp4.lock` next to `movie.mp4`. It marks the file as done, so FFmate doesn't process it again.

FFmate needs write access to the watchfolder to create these files. Without it, FFmate creates no tasks, and the watchfolder's `error` says `the watchfolder must be writable`.

Learn more → [How Watchfolders Work](/docs/watchfolder#how-watchfolders-work)
</details>

<details>
<summary>How do I process a file from a watchfolder again?</summary>

Delete its `.lock` file, e.g. `movie.mp4.lock`. At the next scan, FFmate treats the file as new and creates a task for it.

Learn more → [How Watchfolders Work](/docs/watchfolder#how-watchfolders-work)
</details>

## Clustering

<details>
<summary>How do I run several FFmate instances together?</summary>

Connect them to the same PostgreSQL database. Start each FFmate instance with the same `postgresql://` URI in `--database` and its own `--identifier`:

```bash
ffmate server --database="postgresql://user:pass@db-host:5432/ffmate" --identifier="ffmate-a"
```

They then share one queue. Each task runs on whichever FFmate instance is free, and all tasks can be managed through any of them.

Learn more → [Clustering](/docs/clustering)
</details>

<details>
<summary>Do all FFmate instances need access to the same files?</summary>

Yes. A task can run on any FFmate instance in the cluster, and each one uses the paths in the task exactly as they are written. So every FFmate instance must reach the input and output files under the same path, for example through shared storage mounted at `/media` on every machine. For files that only one machine can reach, use [labels](/docs/flags#labels) so their tasks only run there.

Learn more → [Requirements](/docs/clustering#requirements)
</details>

<details>
<summary>Can I run two FFmate instances on one computer?</summary>

Yes. Give each one its own `--port`, since two FFmate instances can't share a port. The second one stops with `bind: address already in use`. Outside a cluster, also give each one its own `--database` file, otherwise both use the same default database. In a cluster, give each one its own `--identifier`. Without it, both use the computer's name, and FFmate mixes up their tasks, for example it shows a running task as failed.

Learn more → [`--identifier`](/docs/flags#identifier)
</details>

## Server, Monitoring and Debugging

<details>
<summary>How many tasks does FFmate run at the same time?</summary>

Three per FFmate instance by default. Change it with `--max-concurrent-tasks`, e.g. `ffmate server --max-concurrent-tasks 5`. Further tasks wait in `QUEUED` until one of the running tasks finishes.

Learn more → [`--max-concurrent-tasks`](/docs/flags#max-concurrent-tasks)
</details>

<details>
<summary>How do I enable detailed debug logs for the task queue?</summary>

Start the FFmate server with `--debug="debug:task"`. To change the logs while FFmate is running, send `PATCH /api/v1/debug/debug:task`.

Learn more → [Debugging](/docs/debugging)
</details>

<details>
<summary>How do I check that FFmate is running, e.g. from Kubernetes or a load balancer?</summary>

Use `GET /health`. It returns `200` with `{"status":"ok"}` once FFmate is ready and can reach its database, and `500` if the database can't be reached or while FFmate shuts down. It needs no username or password. The [Helm chart](/docs/kubernetes) uses it for its Kubernetes health checks.

Learn more → [Health Endpoint](/docs/ffmate-internals#health-endpoint)
</details>

<details>
<summary>How do I see whether my webhooks were delivered?</summary>

`GET /api/v1/webhooks/executions` lists every webhook delivery, newest first, with the request FFmate sent and the response your server returned.

Learn more → [Webhook logs](/docs/webhooks#webhook-logs)
</details>

<details>
<summary>How do I back up FFmate?</summary>

Run `ffmate backup export backup.json`. The JSON file holds tasks, presets, watchfolders, webhooks, webhook logs and API keys. Add `--include="presets,watchfolders,webhooks"` to save only the setup. The export works with SQLite and PostgreSQL, also while FFmate is running.

Learn more → [Backup Command](/docs/flags#backup-command)
</details>

<details>
<summary>How do I restore a backup or move FFmate to another server?</summary>

Stop every FFmate instance that uses the target database, then run `ffmate backup restore backup.json --database=<target>`. The target can be a SQLite file or a PostgreSQL URI, so this also moves an FFmate instance from SQLite to a cluster. Records with the same `uuid` are replaced, everything else in the database stays.

Learn more → [`ffmate backup restore`](/docs/flags#backup-restore)
</details>

<details>
<summary>How do I keep the database small?</summary>

Tasks, presets, watchfolders and webhooks that were deleted in the Web UI or through the API still take up space in the database. `ffmate prune all` removes them.

To also remove finished tasks and webhook logs that are older than 30 days, run `ffmate prune tasks webhook-logs --all --older-than 30d`.

Learn more → [Prune Command](/docs/flags#prune-command)
</details>

<details>
<summary>Which Prometheus metrics does FFmate have?</summary>

Counters, gauges and histograms for tasks, FFmpeg speed, scripts, watchfolders, webhooks, requests and the cluster, for example `ffmate_tasks_finished_total` and `ffmate_cluster_tasks{status="QUEUED"}`. In a cluster, scrape every FFmate instance.

Learn more → [Metrics](/docs/ffmate-internals#metrics)
</details>

<details>
<summary>Does FFmate send telemetry?</summary>

Yes, by default FFmate sends anonymous usage data, such as its version, operating system, settings and task counts. Turn it off with `--send-telemetry=false`.

Learn more → [`--send-telemetry`](/docs/flags#send-telemetry)
</details>

<details>
<summary>Where can I view API docs for FFmate?</summary>

Start FFmate and open `/swagger` in your browser (e.g., [http://localhost:3000/swagger/index.html](http://localhost:3000/swagger/index.html)) to access the OpenAPI UI.

Learn more → [Swagger](/docs/swagger)
</details>

<details>
<summary>How do I update FFmate to the latest version?</summary>

If you downloaded the `ffmate` file yourself, run `ffmate update`. With Homebrew, run `brew upgrade ffmate`. With a `.deb` or `.rpm` package, download the newer package and install it with `sudo apt install ./<package>.deb` or `sudo dnf install ./<package>.rpm`. For Docker, pull the newest image and restart the container, e.g. `docker compose pull && docker compose up -d`. On Kubernetes, run `helm repo update`, then `helm upgrade` with the new chart version.

Learn more → [Updating FFmate](/docs/getting-started#updating-ffmate)
</details>

<details>
<summary>Where can I get help or report bugs?</summary>

Join the Discord community or file issues on GitHub.

Learn more → [Community & Support](/docs/ffmate-community)
</details>
