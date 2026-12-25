---
title: "FFmate Release Notes"
description: "Changes in every FFmate release: breaking changes, new features, changes and bug fixes, with the release date of each version."
---

# FFmate Release Notes

An overview of new features, enhancements, and bug fixes for each version.

## Version 2.4.0

### Breaking Changes

- **MCP Tool Arguments**
  The tools of the MCP server now take `name`, `command` and all other properties of a task, preset, watchfolder or webhook directly as arguments, no longer inside `body`. For details, see [Tools](/docs/mcp.md#tools).
  <!-- commits: 8cbabed5f -->

- **Metrics**
  The Prometheus metric `ffmate_presets_global_total`, which counted presets created from the built-in preset library, is no longer on `/metrics`. For details, see [Metrics](/docs/ffmate-internals.md#metrics).
  <!-- commits: 448fce72e -->

### New Features

- **Service Command**
  Added a new `ffmate service` command. It installs FFmate as a service on Linux, macOS and Windows, so FFmate runs in the background and starts with the computer. For details, see [Service Command](/docs/flags.md#service-command).
  <!-- commits: 7059bfd8d -->

- **Database Cleanup**
  Added a new `ffmate prune` command. It removes deleted tasks, presets, watchfolders and webhooks from the database. For details, see [Prune Command](/docs/flags.md#prune-command).
  <!-- commits: a30008a24 -->

- **MCP Resources and Prompts**
  Added resources and prompts to the MCP server. AI agents can read how FFmate commands and wildcards work, and get ready-made instructions for converting a file or finding out why a task failed. For details, see [Resources](/docs/mcp.md#resources) and [Prompts](/docs/mcp.md#prompts).
  <!-- commits: 2ca55f3ce -->

- **Prometheus Metrics**
  Added Prometheus metrics that show, for example, how much CPU time and memory FFmpeg uses, how many tasks with each label are queued, and how many files each watchfolder has picked up. For details, see [Metrics](/docs/ffmate-internals.md#metrics).
  <!-- commits: cc7415f69, 9221b8ee1, 2f79fbb60, 80bd6443a, efa0635c3, a0a882b57, d7a6f25e4 -->

- **MCP Access for Websites**
  Added an `--allow-origin` flag to `ffmate mcp http`, which allows a website to use the MCP server from the browser. For details, see [`--allow-origin`](/docs/flags.md#mcp-allow-origin).
  <!-- commits: f9fdd5159 -->

- **Shutdown Time of FFmate Instances**
  Added `stoppedAt` to `GET /api/v1/clients`. It shows when an FFmate instance was shut down, so a planned stop can be told apart from a crash. For details, see [Client Endpoint](/docs/ffmate-internals.md#client-endpoint).
  <!-- commits: a9ef70872 -->

- **Docker Image**
  The Docker image is now also on Docker Hub as `welovemedia/ffmate`, with the same tags as `ghcr.io/welovemedia/ffmate`. For details, see [Running FFmate with Docker](/docs/getting-started.md#running-ffmate-with-docker).
  <!-- commits: d5ce5b9a6 -->

- **Linux Packages**
  FFmate is now also available as a `.deb` package for Debian and Ubuntu and as an `.rpm` package for Fedora, RHEL and Rocky Linux. For details, see [Linux via .deb or .rpm Package](/docs/getting-started.md#linux-packages).
  <!-- commits: 45bfb9e7f -->

### Changes

- **Update Command**
  `ffmate update` no longer replaces FFmate installed with Homebrew, Nix, Snap or a `.deb` or `.rpm` package, or any `ffmate` in `/usr/bin`. It prints the newer version and asks to update with the package manager instead. For details, see [Update Command](/docs/flags.md#update-command).
  <!-- commits: 45bfb9e7f -->

- **Canceling Scripts**
  Canceling a task now also stops a pre- or post-processing script that is running. For details, see [Canceling a Task](/docs/tasks.md#canceling-a-task).
  <!-- commits: 9bba1b1c1 -->

- **MCP Response Format**
  When an AI agent or script calls a tool through `ffmate mcp http`, the MCP server now answers with JSON. The JSON is no longer wrapped in an `event: message` block. For details, see [Sending Requests over HTTP](/docs/mcp.md#sending-requests-over-http).
  <!-- commits: f9fdd5159 -->

- **Swagger UI**
  The Swagger UI now explains every property of a request body, with its limits, default value and an example. For details, see [Swagger](/docs/swagger.md).
  <!-- commits: d18a05100 -->

### Bug Fixes

- **Watchfolders**
  FFmate no longer creates a new task for the same file at every scan when it can't write to the watchfolder. The watchfolder's `error` now says that the folder must be writable. For details, see [How Watchfolders Work](/docs/watchfolder.md#how-watchfolders-work).
  <!-- commits: c4f4d8fc8 -->

- **Task Performance**
  Opening or updating a task no longer takes longer the more tasks FFmate has saved.
  <!-- commits: f23eb4589 -->

- **Task Status**
  A task no longer stays `RUNNING` forever when FFmpeg prints a very long line, e.g. when it writes long metadata to its output.
  <!-- commits: f3b600b46 -->

- **Task Retries**
  Canceling a failed task that waits for its next retry now stops the retry. For details, see [Canceling a Task](/docs/tasks.md#canceling-a-task).
  <!-- commits: 05057f3e7 -->

- **Restarting Tasks**
  FFmate no longer restarts a task while it is running and responds with `412` instead. For details, see [Restarting a Task](/docs/tasks.md#restarting-a-task).
  <!-- commits: 9bba1b1c1 -->

- **Batches**
  FFmate no longer accepts a batch that has no tasks or contains a task without a `name`, and responds with `422` instead. For details, see [How to Submit a Batch of Tasks](/docs/tasks.md#how-to-submit-a-batch-of-tasks).
  <!-- commits: d18a05100 -->

- **Webhook**
  The `batch.finished` webhook no longer fires while a failed task in the batch still has a retry left. For details, see [Batch Events](/docs/webhooks.md#batch-events).
  <!-- commits: efa0635c3 -->

- **Web UI**
  When several users have the Web UI open and one of them goes offline, the Web UI no longer stops updating for the others.
  <!-- commits: 040600d49 -->

- **Interrupted Tasks**
  When FFmate crashes while a task is running, the task's end time is now the time of the crash, not the time FFmate was started again.
  <!-- commits: 59eba6a70 -->

- **MCP Tasks**
  AI agents that follow a task with MCP tasks no longer see a failed task as `completed` while it still has a retry left. For details, see [Following Tasks](/docs/mcp.md#following-tasks).
  <!-- commits: 05057f3e7 -->

- **Task Metrics**
  A failed task with `retries` is no longer counted again for every retry in `ffmate_tasks_failed_total` and `ffmate_tasks_finished_total`. For details, see [Metrics](/docs/ffmate-internals.md#metrics).
  <!-- commits: 2f473c7ed -->

- **WebSocket Metrics**
  The `ffmate_websocket_connections` metric no longer counts connections that are already closed.
  <!-- commits: 040600d49 -->

- **Batch Presets**
  When the tasks in a batch use different presets, FFmate now runs each task with its own preset instead of using the first preset for all of them. For details, see [Submitting Multiple Tasks as a Batch](/docs/tasks.md#submitting-multiple-tasks-as-a-batch). Thanks to [@vefose](https://github.com/vefose).
  <!-- commits: 5255ba28b, 434fe082c -->

- **Wildcards**
  When `inputFile` contains wildcards, `${INPUT_FILE_DIR}` in `outputFile` is now replaced by the real folder of the input file, not by a path that still contains the wildcards. For details, see [Wildcards in the Input File](/docs/wildcards.md#wildcards-in-the-input-file). Thanks to [@vefose](https://github.com/vefose).
  <!-- commits: be73a1b01 -->

- **Watchfolder Filters**
  A watchfolder with both `include` and `exclude` in its `filter` no longer ignores `include`. The `filter` now also matches an extension only after a dot, so `mov` no longer matches a file named `clipmov`. For details, see [Watchfolder Properties](/docs/watchfolder.md#watchfolder-properties). Thanks to [@vefose](https://github.com/vefose).
  <!-- commits: bbca27df9 -->

- **Webhook Events**
  When a watchfolder or webhook can't be saved, FFmate no longer fires a `watchfolder.created` or `webhook.created` webhook for it. For details, see [Global Webhook Events](/docs/webhooks.md#global-webhook-events). Thanks to [@Branson404](https://github.com/Branson404) and [@vefose](https://github.com/vefose).
  <!-- commits: d98acc629, dd904aab3 -->

- **Pre-Processing Scripts**
  When a pre-processing script fails, the task's `error` now shows the script's error even if FFmate can't read the sidecar. When the script changes the input file or `metadata` in the sidecar, wildcards in `outputFile`, e.g. `${INPUT_FILE_BASENAME}`, now use the new values. For details, see [Importing a Task's Sidecar](/docs/pre-post-processing.md#importing-a-task-s-sidecar). Thanks to [@vefose](https://github.com/vefose).
  <!-- commits: d26bc7a92, 1fae5629f -->

- **FFmpeg Commands**
  On Windows, a task no longer fails because its command contains an empty value in quotes, e.g. `-x264-params ""`. Thanks to [@vefose](https://github.com/vefose).
  <!-- commits: 4ab483bb0 -->

## Version 2.3.0 (2026-12-09)

### Breaking Changes

- **New Metric Names**
  Every metric at `/metrics` has a new name, e.g. `ffmate_task_created` is now `ffmate_tasks_created_total`. `ffmate_rest_api` is replaced by `ffmate_http_request_duration_seconds`, and `ffmate_task_preProcessing`, `ffmate_task_postProcessing` and `ffmate_umami` are no longer on `/metrics`. Update Prometheus queries, dashboards and alerts before upgrading. For details, see [Metrics](/docs/ffmate-internals.md#metrics).
  <!-- commits: afbd6a46c -->

### New Features

- **Backup and Restore**
  Added a new `ffmate backup` command. `ffmate backup export` and `ffmate backup restore` save tasks, presets, watchfolders, webhooks, webhook logs and API keys to a JSON file and restore them, for example to move FFmate from SQLite to PostgreSQL. For details, see [Backup Command](/docs/flags.md#backup-command).
  <!-- commits: 44180225e -->

- **Additional Metrics**
  `/metrics` now also shows task results and durations, queue wait times, FFmpeg speed, script exit codes, webhook deliveries, request durations, and the tasks and FFmate instances of the whole cluster. For details, see [Metrics](/docs/ffmate-internals.md#metrics).
  <!-- commits: afbd6a46c -->

- **Intel Hardware Encoding in Docker**
  On `amd64`, the Docker image now includes `intel-media-driver`, so FFmpeg can encode HEVC on Intel graphics hardware. For details, see [Running FFmate with Docker](/docs/getting-started.md#running-ffmate-with-docker).
  <!-- commits: 12d6e84e8 -->

### Bug Fixes

- **Task Progress**
  A task's `progress` and `remaining` no longer get invalid values when the input's duration is unknown or FFmpeg reports a speed of 0. `progress` stays at `0` and `remaining` is `-1`. Thanks to [@vefose](https://github.com/vefose).
  <!-- commits: 60fb62c0d -->

- **Update Check**
  `ffmate update` now reports `no newer version found` when the newest version is already installed, instead of installing it again.
  <!-- commits: a4577f9ae -->

## Version 2.2.0 (2026-12-04)

### New Features

- **Webhook Timestamp**
  Every webhook payload now includes a `timestamp` in UTC. For details, see [Webhook Payload](/docs/webhooks.md#webhook-payload).

- **API Keys**
  Added support for API keys to access the REST API. API keys can be created in the Web UI or through the REST API. For details, see [API Keys](/docs/api-keys.md).

- **MCP Server**
  Added an MCP server that lets AI assistants and agents create and follow tasks and manage presets, watchfolders and webhooks. Start it with `ffmate mcp`, or install the MCP bundle that comes with each release. For details, see [MCP Server](/docs/mcp.md).

- **FFmate Instance Labels in Task Details**
  Task details in the Web UI now show the labels of the FFmate instance that ran the task. For details, see [Task Details](/docs/web-ui.md#task-details).

### Changes

- **Health, Version and Swagger Endpoints**
  `/health`, `/api/v1/version` and the Swagger UI are now publicly accessible and no longer require a username and password. For details, see [--basic-auth](/docs/flags.md#basic-auth).

- **API Metrics**
  The `ffmate_rest_api` metric at `/metrics` now counts requests per endpoint, e.g. `/api/v1/tasks/{uuid}`, instead of counting every task's URL separately. For details, see [Metrics](/docs/ffmate-internals.md#metrics).

- **Webhook Retries**
  Webhooks are now also retried when the receiver responds with a status other than `2xx`. Each try times out after 10 seconds. For details, see [Webhooks](/docs/webhooks.md).

### Bug Fixes

- **Deleting Running Tasks**
  FFmate no longer deletes a task while it is running and responds with `412` instead. For details, see [Deleting a Task](/docs/tasks.md#deleting-a-task).

- **Webhook Event Names**
  Webhooks now accept only the events listed in the docs. Unknown event names are rejected with `422`. For details, see [Webhooks](/docs/webhooks.md#direct-webhooks).

- **Sidecar Import**
  Importing a sidecar now updates only the name, command, input and output files, metadata, priority and labels. For details, see [Importing a Task's Sidecar](/docs/pre-post-processing.md#importing-a-task-s-sidecar).

- **Canceling Tasks**
  When a task is canceled, FFmate now stops FFmpeg right away. For details, see [Canceling a Task](/docs/tasks.md#canceling-a-task).

- **Tasks in a Cluster**
  In a cluster, two FFmate instances no longer pick up and run the same task. For details, see [Clustering](/docs/clustering.md#tasks-in-a-cluster).

- **Interrupted Tasks**
  When an FFmate instance crashes, its running, pre-processing and post-processing tasks are now set to `DONE_ERROR` and retried if they have `retries` left. For details, see [When an FFmate Instance Fails](/docs/clustering.md#when-an-ffmate-instance-fails).

- **Output File Wildcards**
  When `${UUID}` or a time wildcard is used in `outputFile`, it now resolves to the same value during pre-processing, task execution and post-processing. For details, see [Wildcards](/docs/wildcards.md#unique-identifier).

- **Chained FFmpeg Commands**
  FFmpeg commands chained with `&&`, e.g. for two-pass encoding, now run one after the other. File names that contain `&&` no longer break the command. For details, see [FFmpeg Path](/docs/wildcards.md#ffmpeg-path).

- **Script Errors**
  When a pre- or post-processing script fails, the task's `error` now shows the reason, e.g. `failed to start script` when the script can't be found. For details, see [How Exit Codes Work](/docs/pre-post-processing.md#how-exit-codes-work).

- **Watchfolder Scans**
  Watchfolders now run all `growthChecks` before picking up a file. A changed `interval` now applies from the next scan. For details, see [Watchfolder Properties](/docs/watchfolder.md#watchfolder-properties).

- **Watchfolder Task Creation**
  If a watchfolder can't create a task for a file, e.g. because its preset is missing, it now tries the file again at a later scan. For details, see [How Watchfolders Work](/docs/watchfolder.md#how-watchfolders-work).

- **Watchfolders in a Cluster**
  In a cluster, a new watchfolder now runs on every FFmate instance within a few seconds. For details, see [Watchfolders in a Cluster](/docs/clustering.md#watchfolders-in-a-cluster).

- **Watchfolder Labels in a Cluster**
  An FFmate instance whose labels don't match a watchfolder no longer blocks the other FFmate instances from scanning it. For details, see [Watchfolders in a Cluster](/docs/clustering.md#watchfolders-in-a-cluster).

- **Swagger UI**
  Requests sent with **Try it out** in the Swagger UI now go to the address the Swagger UI was opened from, instead of always to `localhost`. For details, see [Swagger](/docs/swagger.md).

- **Swagger UI Parameters**
  The Swagger UI now has the `uuid` field for updating presets, watchfolders and webhooks, so **Try it out** works for them. For details, see [Swagger](/docs/swagger.md).

- **Clients Pagination**
  Pagination with `page` and `perPage` now works in `GET /api/v1/clients`. For details, see [Client Endpoint](/docs/ffmate-internals.md#client-endpoint).

- **Preset Update**
  Updating a preset no longer logs an error.

- **Update Notice in the Web UI**
  The Web UI now shows **Update available** only when a newer release exists.

- **FFmpeg Path on the Clients Page**
  The **Clients** page and `GET /api/v1/clients` now show the FFmpeg path right after FFmate starts. For details, see [Clients](/docs/web-ui.md#clients).

- **Startup Error Message**
  FFmate no longer logs `failed to clean up running tasks on startup: bad parameter or other API misuse` when it starts.

- **In-Memory Database**
  FFmate started with `--database=":memory:"` now keeps all its data in one database. Requests no longer fail with `no such table`. For details, see [--database](/docs/flags.md#database).

## Version 2.1.1 (2026-11-06)

### Changes

- **Docker `latest` Tag**
  `ghcr.io/welovemedia/ffmate:latest` now always points to the newest release. For details, see [Running FFmate with Docker](/docs/getting-started.md#running-ffmate-with-docker).

## Version 2.1.0 (2026-11-05)

### Breaking Changes

- **Tray Icon Removed**
  The experimental system tray icon and its `--tray` flag have been removed. Starting FFmate with `--tray` now fails with an `unknown flag` error, so remove the flag from your scripts and services before upgrading.

- **Quotes Around File Path Wildcards**
  FFmate now puts quotes around file path wildcards, such as `${INPUT_FILE}` or `${OUTPUT_FILE_DIR}`, in the command and in `scriptPath`. Paths with spaces now work with every one of these wildcards. Remove any quotes placed around these wildcards before upgrading: `"${OUTPUT_FILE_DIR}/${INPUT_FILE_BASENAME}.jpg"` now becomes a path with stray `'` characters, and FFmpeg fails. Write `${OUTPUT_FILE_DIR}/${INPUT_FILE_BASENAME}.jpg` instead. For details, see [Wildcards](/docs/wildcards.md).

### New Features

- **Choose the Network Address**
  The new `--host` flag sets the network address FFmate listens on. The default stays `0.0.0.0`. Use `--host 127.0.0.1` to keep FFmate on the local machine. For details, see [--host](/docs/flags.md#host).

- **Basic Authentication**
  The new `--basic-auth` flag protects the API, the Web UI and all other endpoints with a username and password. For details, see [--basic-auth](/docs/flags.md#basic-auth).

- **Labels**
  FFmate instances, tasks, presets and watchfolders can now have labels. An FFmate instance only processes tasks and watchfolders whose labels match its own. For details, see [--labels](/docs/flags.md#labels) and [Clustering](/docs/clustering.md#tasks-in-a-cluster).

- **Automatic Retries**
  Tasks and presets have a new `retries` property. FFmate puts a failed task back into the queue up to that many times. For details, see [Task Properties](/docs/tasks.md#task-properties).

- **Interrupted Tasks**
  If an FFmate instance crashes or is stopped while tasks are running, those tasks no longer stay `RUNNING` forever. They are set to `DONE_ERROR` when the FFmate instance starts again, or in a cluster by the other FFmate instances after about 60 seconds. For details, see [Clustering](/docs/clustering.md#when-an-ffmate-instance-fails).

- **Labels and Task Limit per FFmate Instance**
  `GET /api/v1/clients` now shows the `labels` and the `maxConcurrentTasks` limit of every FFmate instance, so it's easy to see which FFmate instance takes which tasks. For details, see [Client Endpoint](/docs/ffmate-internals.md#client-endpoint).

- **Labels and Retries in the Web UI**
  The preset form has new fields for labels and retries, and the watchfolder form a field for labels. The details of tasks, presets and watchfolders show their labels, and task details show how many retries have run. For details, see [Web UI](/docs/web-ui.md).

- **FFmate Instance Details**
  Clicking an FFmate instance on the Clients page opens its details: version, FFmpeg, labels, operating system, architecture and the maximum number of concurrent tasks. For details, see [Clients](/docs/web-ui.md#clients).

- **Install Development Builds**
  `ffmate update --dev` updates FFmate to the latest development build, so new features can be tested before they are released. Development builds aren't meant for production. For details, see [Update Command](/docs/flags.md#update-command).

### Changes

- **Docker Image**
  The Docker image now ships [jellyfin-ffmpeg](https://github.com/jellyfin/jellyfin-ffmpeg) for more codecs, and it can run as a non-root user. For details, see [Running FFmate with Docker](/docs/getting-started.md#running-ffmate-with-docker).

- **Startup Messages**
  FFmate now logs each startup step, which helps when the database connection is slow.

### Bug Fixes

- **Canceling During Pre- and Post-Processing**
  A task canceled while its pre- or post-processing script runs now stays canceled. Before, the task ended as `DONE_SUCCESSFUL`, and a task canceled during pre-processing still ran FFmpeg.

- **Output Wildcards**
  `${OUTPUT_FILE_BASE}` and `${OUTPUT_FILE_DIR}` now resolve the output file instead of the input file, and `${OUTPUT_FILE_EXTENSION}` no longer leaves a stray `}`. For details, see [Wildcards](/docs/wildcards.md).

- **Task Status Filter**
  `GET /api/v1/tasks?status=…` now filters the list by status. A status that doesn't exist is rejected with an error. For details, see [Monitoring All Tasks](/docs/tasks.md#monitoring-all-tasks).

- **Unreachable Webhooks**
  FFmate no longer crashes when a webhook URL can't be reached. It now tries again after 3, 5 and 10 seconds, and logs an error if every try fails.

- **Empty Script Path**
  A `scriptPath` that contains only spaces now fails the task with `processing script resolves to an empty command`. Before, FFmate crashed.

- **Restarting a Task After a Failed Script**
  A restarted task now runs its pre- and post-processing scripts again. Before, the task kept the error of the failed script, skipped the script and failed again straight away.

- **PostgreSQL Connection**
  A PostgreSQL URI with a port, e.g. `postgresql://user:pass@db:5433/ffmate`, now connects. Before, FFmate stopped on startup with a `hostname resolving error`. Several options in one URI, e.g. `?sslmode=require&connect_timeout=10`, now work too.

- **Telemetry Errors**
  FFmate no longer crashes if sending telemetry fails.

## Version 2.0.18 (2026-02-20)

### Bug Fixes

- **PostgreSQL Options**
  Options at the end of the PostgreSQL URI now work. Before, FFmate put an extra `?` in front of them, so the database didn't receive them. This matters for example when connecting to a PostgreSQL server without SSL, such as a local Docker container: `postgresql://user:pass@localhost/ffmate?sslmode=disable`.

## Version 2.0.15 (2025-10-07)

### Bug Fixes

- **Preset Scripts**
  Tasks created from a preset now get the preset's pre- and post-processing scripts.

## Version 2.0.14 (2025-10-01)

### Bug Fixes

- **Web UI on Windows**
  The Web UI now loads on Windows.

- **PostgreSQL URI**
  FFmate no longer treats a `postgresql://` URI as a file path when it prepares the database folder.

## Version 2.0.10 (2025-10-01)

### Bug Fixes

- **Database Folder**
  FFmate now creates the folder for the SQLite database on startup if it doesn't exist.

## Version 2.0.7 (2025-09-27)

### Changes

- **Telemetry**
  Telemetry now includes the cluster and session IDs.

### Bug Fixes

- **Watchfolders in the Web UI**
  The Web UI now uses the renamed `/watchfolders` endpoint.

## Version 2.0.2 (2025-09-26)

### Changes

- **Clear Error When the Server Can't Start**
  If FFmate can't start its server, for example because another program already uses port 3000, it now logs `failed to start ffmate server` with the reason and exits. Before, it kept running without the API and Web UI. To use another port, start FFmate with [`--port`](/docs/flags.md#port).

## Version 2.0.1 (2025-09-26)

### Breaking Changes

- **Endpoint Names**
  The endpoints are now consistently plural: `/api/v1/watchfolders` and `/api/v1/batches`. The singular `/api/v1/watchfolder` and `/api/v1/batch` from 2.0.0 have been removed.

## Version 2.0 (2025-09-26)

FFmate 2.0 is a **complete rewrite** of the project, powered by the amazing [Goyave](https://goyave.dev/) framework. This new version delivers a more structured, maintainable, and efficient codebase, paving the way for community members to get involved and shape FFmate’s future.
While we’ve aimed to remain mostly backward-compatible with 1.x, some adjustments to existing setups may be necessary.

### Breaking Changes

- **Task Batch**
  The endpoint has changed from `/api/v1/tasks/batch` to `/api/v1/batches`. For details, see [Batch Task](/docs/tasks.md#submitting-multiple-tasks-as-a-batch).

- **Task Batch Format**
  The batch object format has been updated: it is now an object containing a `tasks` array instead of being an array itself. This change allows for future enhancements to the Batch feature. For details, see [Batch Task](/docs/tasks.md#submitting-multiple-tasks-as-a-batch).

- **Log Level**
  The `--loglevel` (`-l`) argument has been removed in favor of [Debugo](https://github.com/yosev/debugo). Use `--debug` instead. For details, see [Debugging](/docs/debugging.md).

- **Short Command-Line Arguments**
  The short versions of command-line arguments, e.g. `-p` for `--port` or `-b` for `--database`, have been removed. Only `-d` for `--debug` remains. Switch to the long versions.
  This change was made due to the growing number of arguments, which makes it difficult to avoid conflicts with single-letter flags. For details, see [CLI](/docs/flags.md).

### New Features

- **Cluster Mode**
  FFmate can now run in cluster mode with multiple instances sharing the same **Postgres** database. For details, see [Clustering](/docs/clustering.md).

- **Clients Endpoint**
  Added an endpoint to list all FFmate instances connected to the cluster. For details, see [Listing Cluster Clients](/docs/ffmate-internals.md#client-endpoint).

- **Identifier Argument**
  Added a new CLI argument to set the name for each FFmate instance, making it easier to recognize. For details, see [--identifier](/docs/flags.md#identifier).

- **Health Endpoint**
  Added a new `/health` endpoint that orchestration tools like Kubernetes can use to monitor the health of an FFmate instance. For details, see [Health Endpoint](/docs/ffmate-internals.md#health-endpoint).

- **Extended Metrics**
  Added new gauges for `webhooks` and `websocket`. For details, see [Metrics](/docs/ffmate-internals.md#metrics).

- **Direct Webhooks**
  Added support for fine-grained webhooks in tasks and presets. For details, see [Global and Direct Webhooks](/docs/webhooks.md).

- **Webhook Logs & Retries**
  Webhook executions are now persistently stored in the database, and failed deliveries are retried automatically. For details, see [Webhook Logs](/docs/webhooks.md#webhook-logs) and [Webhook Retries](/docs/webhooks.md#setting-up-your-webhook-endpoint).

- **Watchfolder Lock**
  Watchfolders now create `.lock` files for processed items. These prevent files from being reprocessed after restarts. For details, see [Watchfolder Lock](/docs/watchfolder.md#how-watchfolders-work).

- **UI Refresh**
  The UI has been modernized as a first step toward a more polished and consistent experience, with more improvements planned.
  Images in this [documentation](/docs/web-ui.md) are temporarily outdated and will be updated once the full UI redesign is complete.

### Improvements

- **Test Coverage**
  Test coverage has been expanded to cover all major core components of the codebase.

### Bug Fixes

- **Race Conditions**
  Multiple race conditions have been resolved in watchfolders, tasks, and config handling.

### Changes

- **FFmpeg Detection**
  In version 2.0, **FFmpeg** detection stops once FFmpeg has been found, saving resources. If FFmpeg isn't found at startup, FFmate checks again every 10 seconds.

## Version 1.2.0 (2025-09-08)

### New Features

- **`${FFMPEG}` Wildcard**
  Added a wildcard that resolves to the configured FFmpeg binary path. For details, see the [wildcards](/docs/wildcards.md#ffmpeg-path).

- **FFmpeg Command Chaining with `&&`**
  You can now chain multiple FFmpeg commands in a single task using `&&`. For details, see the [task properties](/docs/tasks.md#task-properties).

- **Task Metadata Wildcard**
  Added `${METADATA_<json-path>}` to resolve values from the task’s `metadata` object across commands, inputs, outputs, and scripts. For details, see the [wildcards](/docs/wildcards.md#task-metadata).

- **Watchfolder Metadata**
  Tasks created by watchfolders now include file information under `metadata.ffmate.watchfolder` (fields include `path`, `relativeDir`, `relativePath`, and the watchfolder `uuid`). For details, see the [watchfolder](/docs/watchfolder.md#how-watchfolders-work).

- **Sidecar Re-Import in Pre-Processing**
  Added the option to re-import the task’s `sidecar` after the pre-processing script finishes. For details, see the [Pre-Post Processing](/docs/pre-post-processing.md#importing-a-task-s-sidecar).

- **Webhooks API: Get & Update**
  Added new REST endpoints to retrieve a single webhook and to update an existing webhook. For details, see the [webhooks](/docs/webhooks.md).

- **Webhooks in the Web UI**
  The web UI now supports creating, viewing, and updating webhooks. For details, see the [webui](/docs/web-ui.md#webhooks).

### Changes

- **Progress Output Throttling**
  FFmate now adds `-stats_period 1` to every FFmpeg command, limiting progress output to one update per second. For details, see the [task](/docs/tasks.md#task-properties).

- **Docker Image Tools**
  The Docker image now includes `bash` and `jq`.

- **Docker Environment Variable Rename**
  In the Dockerfile, the `DB` environment variable has been replaced with `DATABASE`.

- **Go Runtime Update**
  Updated Go to version `1.25.0`.

## Version 1.1.0 (2025-07-14)

### New Features

- **Automatic Output Folder Creation**
  FFmate now creates output directories automatically if they do not exist.

- **FFmpeg Detection**
  FFmate checks for FFmpeg in the system’s default PATH or the location specified by the `--ffmpeg` flag, and logs a warning in both the web UI and logs if it’s not found.

### Changes

- **Docker Debug Mode Disabled by Default**
  The Docker image now ships with debugging turned off by default.

- **Removed AI Endpoint and flag**
  The `/ai` endpoint and the `--ai` flag introduced in v1.0.8 have been removed in favor of a future database-driven configuration setting.

### Bug Fixes

- **Script Error Logging**
  FFmate now logs stderr output when a pre- or post-process script exits with a non-zero code.

## Version 1.0.8 (2025-05-29)

### New Features

- **Windows Support**
  FFmate is now fully compatible with Windows. A dedicated installer is available for download — [get it here](https://github.com/welovemedia/ffmate/releases/tag/1.0.8).

- **New API Endpoint: `/client`**
  Introduced a new endpoint that returns detailed information about the client environment, including system architecture, operating system, and FFmate version.

- **FFmate AI (Preview)**
  Initial support for the FFmate AI assistant is now available. This release includes:
  - A new `--ai` flag to enable AI-related features
  - A new `/ai` REST endpoint to retrieve model-related information

- **Suspend Watchfolder Scanning**
  A `suspended` flag has been added to enable temporary pausing of active watchfolders without removing or modifying their configuration.

### Improvements

- **Automatic Update Checks**
  FFmate now performs periodic checks for new releases. When an update is available, a notification appears in the web UI or is printed to the console in headless mode.

### Bug Fixes

- **Reduced CPU Usage in Queue Processing**
  Resolved an issue where the task update loop executed too frequently, resulting in high CPU usage.
