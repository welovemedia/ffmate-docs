---
title: "FFmate Internals: Architecture and Queue"
description: "How the parts of FFmate fit together: REST API, task queue, database, Web UI, WebSocket events, health endpoint and metrics."
---

# FFmate Internals

This section breaks down FFmate’s core components and how they work together. It’s handy when you’re troubleshooting, tweaking settings, or plugging FFmate into your existing infrastructure

### High-Level Component Diagram

```mermaid
graph TD
    %% ─── UI & API ─────────────────────────
    WebUI["Web UI"]:::ui
    REST_API["REST API"]:::api
    WebUI --> REST_API

    %% ─── Services (single row) ───────────
    subgraph Services ["Services"]
        direction LR
        TaskSvc["Task Service"]:::svc
        PresetSvc["Preset Service"]:::svc
        WatchfolderSvc["Watchfolder Service"]:::svc
        WebhookSvc["Webhook Service"]:::svc
    end
    REST_API --> TaskSvc
    REST_API --> PresetSvc
    REST_API --> WatchfolderSvc
    REST_API --> WebhookSvc

    %% ─── Core & DB choice ────────────────
    subgraph Core ["Core"]
        direction LR
        FFMate["FFmate"]:::core
        DBChoice{Database }:::core
        DB_SQLITE[(SQLite DB)]:::db
        DB_PG[(PostgreSQL DB)]:::db
    end

    TaskSvc --> FFMate
    PresetSvc --> FFMate
    WatchfolderSvc --> FFMate
    WebhookSvc --> FFMate

    FFMate --> DBChoice
    DBChoice -->|SQLite| DB_SQLITE
    DBChoice -->|PostgreSQL| DB_PG

    %% ─── ffmpeg binary in dashed box ─────
    subgraph FFmpegBlock [" "]
        direction LR
        FFmpeg["ffmpeg Binary"]:::ffbin
    end
    style FFmpegBlock stroke-dasharray:5 5,stroke:#555,fill:none
    FFMate --> FFmpeg

    %% ─── Stronger colour palette + black text ──────────
    classDef ui     fill:#99d6ff,stroke:#2060a0,stroke-width:1.2px,color:#000000;
    classDef api    fill:#b3e0ff,stroke:#2060a0,stroke-width:1.2px,color:#000000;
    classDef svc    fill:#bdb4ff,stroke:#4b44a0,stroke-width:1.2px,color:#000000;
    classDef core   fill:#99ff99,stroke:#2d7a2d,stroke-width:1.2px,color:#000000;
    classDef db     fill:#ffcc80,stroke:#b36b00,stroke-width:1.2px,color:#000000;
    classDef ffbin  fill:#ff99cc,stroke:#b3366b,stroke-width:1.2px,color:#000000;
```

## REST API

The [REST API](/docs/swagger.md), is the primary way external clients (including the FFmate Web UI, scripts, or other services) interact with and control FFmate.

*   **Functionality:** Provides endpoints for CRUD (Create, Read, Update, Delete) operations on:

    *   Tasks – The core job management endpoints (e.g., create single or batch jobs, list all jobs, get real-time status, cancel, restart, and delete).
    *   Presets – Manage reusable transcoding templates (e.g., create, list, update, and delete presets).
    *   Watchfolders – Create jobs from a local or remote directory (e.g., create, list, update, and delete watch folder configurations).
    *   Webhooks – Configure and trigger real-time notifications for your own applications (e.g., create, list, update, delete, and view execution history).
    *   Clients – Monitor the FFmate instances in your cluster (e.g., list all connected FFmate instances and their status).
    *   System & Status – Manage and monitor the FFmate (e.g., check instance health, get the application version, and adjust log verbosity at runtime).

### Error Responses

When the REST API can't process a request, it responds with a `4xx` or `5xx` status code and a JSON object that describes the error. For example, a request for a task that doesn't exist gets `400`:

```json
{
  "code": "001.000.0003",
  "err": "bad.request",
  "message": "task for given uuid not found",
  "docs": "https://docs.ffmate.io/docs/tasks#monitoring-a-task"
}
```

*   **`message`** – What went wrong.
*   **`docs`** – A link to the docs section about the request.
*   **`code`** and **`err`** – The type of error, as a number and as a name:

| `code` | `err` | Status code | When |
| --- | --- | --- | --- |
| `001.000.0003` | `bad.request` | `400` | FFmate can't carry out the request, for example because no task has this `uuid`. |
| `001.000.0009` | `precondition.failed` | `412` | The current state doesn't allow the request, for example deleting a task that is still running. |

If a field or query parameter is missing or has an invalid value, FFmate responds with `422` and lists what is wrong with each one. This is the response to a new task without a `name`:

```json
{
  "error": {
    "body": {
      "fields": {
        "name": {
          "errors": ["The name must be a string.", "The name is required."]
        }
      }
    }
  }
}
```

For an invalid query parameter, `error` contains `query` instead of `body`.

Other errors only have an `error` text, for example `{"error":"Not Found"}` with `404` for a path that doesn't exist.

## Database

FFmate supports **SQLite** for standalone instances (default out of the box) and **PostgreSQL** for clustered setups

*   **Data Stored:**
    *   Tasks: All details about transcoding jobs, including their status, progress, input/output files, commands, priority, pre/post-processing info, timestamps, and any errors.
    *   Presets: Definitions for reusable transcoding templates.
    *   Webhooks: Configurations for URLs to be notified on specific events.
    *   Watchfolders: Settings for monitored directories, including paths, intervals, associated presets, and filters.
    *   Clients: A list of each FFmate instance connected to the database, with its identifier, version, OS, labels, task limit, and a heartbeat timestamp of when it was last online.

## Web UI

FFmate includes a modern [web-based user interface](/docs/web-ui.md) for managing and monitoring tasks, presets, watchfolders, webhooks and clients.

*   **Access:** When FFmate server starts, the Web UI is served from the `/ui` path (e.g., `http://localhost:3000/ui`). Opening `/` redirects there.
*   **Backend Communication:** The Web UI communicates with the FFmate service via:
    *   `REST API`: For actions like creating tasks, fetching lists, deleting presets, etc.
    *   `WebSockets`: For receiving real-time updates like task progress, new log messages, and status changes. See [WebSocket Endpoint](#websocket-endpoint).

## Webhooks

[Webhooks](/docs/webhooks.md) let FFmate notify external systems about events by sending HTTP `POST` requests to configured URLs.  

FFmate supports two types of webhooks:  
- [**Global**](/docs/webhooks.md#global-webhooks): each one sends one event to one URL.  
- [**Direct**](/docs/webhooks.md#direct-webhooks): attach webhooks to individual [tasks](/docs/tasks.md#task-properties) or [presets](/docs/presets.md#presets-properties) for more fine-grained notifications.

* **Configuration:**
  * Global webhooks can be created through the `REST API` (`/api/v1/webhooks`) or the [Web UI](/docs/web-ui.md#webhooks).  
  * Direct webhooks are defined directly in a `task` or `preset`.  
    *   Each webhook configuration includes:
        *   **Event (`event`):** The specific FFmate event that will trigger this webhook (e.g., `task.created`, `task.updated`, `batch.finished`, `preset.deleted`).
        *   **URL (`url`):** The external HTTP(S) endpoint to which FFmate will send the notification.
*   **Triggering:** When a configured event occurs within FFmate:
    *   FFmate automatically sends an HTTP POST request.
    *   This request is sent to the `URL` defined in the webhook configuration.
    *   The body of the request contains a JSON payload detailing the `event` that occurred and relevant `data` associated with it.
*   **Payload Structure:**
    ```json
    {
      "event": "event.name.here",
      "timestamp": "2025-02-13T14:05:32Z",
      "data": { ... }
    }
    ```

## Watchfolder

The [Watchfolder](/docs/watchfolder.md) feature allows FFmate to monitor directories for new files and automatically create transcoding tasks for them based on a specified preset.

*   **Configuration:** Watchfolders are configured via the `REST API` or `Web UI`. Each configuration includes:
    *   **Path (`path`):** The directory to monitor, including its subfolders.
    *   **Preset (`preset`):** The `uuid` of the preset to apply to newly detected files.
    *   **Interval (`interval`):** How often the directory is scanned, in seconds (e.g., `10`).
    *   **Filter (`filter`):** (Optional) Rules to include or exclude specific files by extension, set in `filter.extensions`.
    *   **Growth Checks (`growthChecks`):** How many scan intervals a file must remain stable in size before being processed.
    *   **Labels (`labels`):** (Optional) Which FFmate instances scan the watchfolder.
*   **Monitoring Process:**
    *   FFmate starts monitoring configured directories upon startup or configuration changes.
    *   Directories are scanned periodically based on the configured `interval`.
    *   New files are detected. Hidden files, whose names start with `.`, are skipped.
    *   Files must remain the same size for the number of scans defined by `growthChecks` before they are considered ready for processing.
    *   Configured `filters` are applied to the relevant files.
        - If a file matches an extension in `exclude`, it will be skipped—even if it also matches `include`.
    *   A new task is automatically created for each stable, filtered file.
    *   The `preset` is applied to the new task.
    *   FFmate creates an empty `.lock` file next to it (e.g., `movie.mp4` → `movie.mp4.lock`). This permanent marker makes sure the file won’t be processed again by the watchfolder, even after a restart.
*   **Dynamic Updates:** Changes to Watchfolder settings (create, update, delete) in the API or UI apply from the next scan, without the need for restarting FFmate.

## Task Queue

This is the core process where your transcoding jobs are managed and processed from submission to completion.

*   **Queueing:**
    *   New tasks from the API or from watchfolders are added to a queue. FFmate checks the queue every second.
    *   Tasks are processed based on their **Priority** (higher priority first) and then by creation time.
    *   Initially, tasks are in the `QUEUED` status.
*   **Concurrency Control:**
    *   FFmate limits the number of tasks running simultaneously.
    *   This limit is controlled by the [`--max-concurrent-tasks`](/docs/flags.md#max-concurrent-tasks) server setting.
    *   When a slot becomes available, the next task from the queue starts processing.
    *   With [`--labels`](/docs/flags.md#labels), an FFmate instance only picks up tasks without labels and tasks with a matching label.
*   **Task Lifecycle:** Once a task is selected from the queue:
    *   **Pre-processing:** If a pre-processing script is defined, the status changes to `PRE_PROCESSING` and the script is executed before `ffmpeg`.
    *   **`ffmpeg` Execution:** The status changes to `RUNNING` and the primary transcoding command (`ffmpeg`) is executed.
    *   **Progress Monitoring:** FFmate monitors `ffmpeg`'s output to track progress (e.g., percentage complete, time remaining). This progress is updated in the database and pushed via `WebSockets`.
    *   **Post-processing:** If a post-processing script is defined and `ffmpeg` completed successfully, the status changes to `POST_PROCESSING` and the post-processing script is executed.
    *   **Completion:** The task status is updated to reflect the outcome: `DONE_SUCCESSFUL`, `DONE_ERROR`, or `DONE_CANCELED`. Error details are saved in the task's `error` field.
    *   **Retries:** If a task with [`retries`](/docs/tasks.md#task-properties) fails, FFmate puts it back into `QUEUED` after 3 seconds.
*   **Notifications:** Throughout a task's lifecycle, status changes and progress updates are broadcast via `WebSockets` (used by the `Web UI`) and can trigger configured `Webhooks`.

### Health Endpoint

FFmate comes with a built-in **health endpoint** that shows if an FFmate instance is up, initialized, connected to its database, and ready for requests.  

* **Endpoint:** `GET /health`

#### Responses

* **200 OK** — The FFmate instance has finished starting, can reach its database, and is ready for requests.  
  ```json
  {"status":"ok"}
  ```

* **500 Internal Server Error**: The FFmate instance can't reach its database or is shutting down. While it starts, `/health` doesn't accept connections until it can answer with `200`.
  ```json
  {"status":"error"}
  ```

#### When to Check It

This endpoint is meant for **automated health checks**. Tools like **Kubernetes**, **Docker Swarm**, or any **load balancer** can ping it to decide if an FFmate instance is ready to take traffic or still alive. The health check needs no username or password, also when FFmate runs with [`--basic-auth`](/docs/flags.md#basic-auth). The [Helm chart](/docs/kubernetes.md) uses it for its Kubernetes health checks.

::: info
This is a check of one FFmate instance and its connection to the database. It doesn’t confirm the state of other FFmate instances in a [cluster](/docs/clustering.md).
:::

Example

```bash
curl -X GET http://localhost:3000/health
```

### Client Endpoint

This endpoint lists all FFmate instances that are connected to the database and provides their current status and configuration details.

*   **Endpoint:** `GET /api/v1/clients`

**Query Parameters:**

- **`page`** *[optional]* – Specifies which page of results to retrieve. Default: `0`.
- **`perPage`** *[optional]* – Defines how many FFmate instances should be included in each page. Default: `100`. Maximum: `100`.

#### Responses

*   **200 OK** — Returns a JSON array of all known FFmate instances, sorted with the most recently seen one first. The `X-Total` response header provides the total number.

    ```json
    [
      {
        "identifier": "transcoder-alpha",
        "session": "9ada1023-48ab-423c-8b32-8b5e482f24c4",
        "cluster": "1bf42674-941f-4389-8525-48fa6613d77d",
        "labels": ["gpu"],
        "os": "linux",
        "arch": "amd64",
        "version": "2.1.0",
        "ffmpeg": "/usr/bin/ffmpeg",
        "maxConcurrentTasks": 3,
        "lastSeen": 1678886400000,
        "stoppedAt": 0,
        "self": true
      },
      {
        "identifier": "transcoder-beta",
        "session": "e5f6a7b8-1c2d-4e3f-9a0b-1c2d3e4f5a6b",
        "cluster": "1bf42674-941f-4389-8525-48fa6613d77d",
        "os": "linux",
        "arch": "amd64",
        "version": "2.1.0",
        "ffmpeg": "/usr/bin/ffmpeg",
        "maxConcurrentTasks": 3,
        "lastSeen": 1678886395000,
        "stoppedAt": 1678886395000
      }
    ]
    ```
    *   **`identifier`**: The unique name of the FFmate instance (from the [--identifier](/docs/flags.md#identifier) flag).
    *   **`session`**: A new ID each time the FFmate instance starts.
    *   **`cluster`**: The ID of the cluster. All FFmate instances that share a database have the same value.
    *   **`labels`**: The labels of the FFmate instance (from the [--labels](/docs/flags.md#labels) flag). Left out if there are none.
    *   **`os`** / **`arch`**: The operating system and CPU architecture.
    *   **`version`**: The version of `ffmate` running on that FFmate instance.
    *   **`ffmpeg`**: The path of the `ffmpeg` binary the FFmate instance uses.
    *   **`maxConcurrentTasks`**: How many tasks the FFmate instance runs at the same time (from the [--max-concurrent-tasks](/docs/flags.md#max-concurrent-tasks) flag).
    *   **`lastSeen`**: The "heartbeat" timestamp (in Unix milliseconds) when the FFmate instance last checked in.
    *   **`stoppedAt`**: When the FFmate instance was shut down, in Unix milliseconds. `0` while it is running, and also when it stopped without being shut down.
    *   **`self`**: `true` for the FFmate instance that answered the request. Left out for all others.

#### When to Check It

This endpoint is designed for **monitoring and managing your FFmate** [cluster](/docs/clustering.md). It's the primary way to get a real-time overview of all active FFmate instances. 

::: info
Each FFmate instance sends a "heartbeat" update to the database every 15 seconds. FFmate itself treats an FFmate instance as offline when its `lastSeen` timestamp is older than 60 seconds.
:::

#### Example

```bash
curl -X GET http://localhost:3000/api/v1/clients
```

### WebSocket Endpoint

The Web UI receives live updates over a WebSocket connection. Other tools can connect to it too.

*   **Endpoint:** `ws://localhost:3000/api/v1/ws`

Every message is a JSON object with a `subject` and a `payload`. The payload is the full object, for example the task that changed:

```json
{
  "subject": "task:updated",
  "payload": { "uuid": "a1b2c3d4-...", "status": "RUNNING", "progress": 42.5 }
}
```

| Subject | Sent when |
| --- | --- |
| `task:created`, `task:updated`, `task:deleted` | A task is created, changes or is deleted. |
| `preset:created`, `preset:updated`, `preset:deleted` | A preset is created, changes or is deleted. |
| `watchfolder:created`, `watchfolder:updated`, `watchfolder:deleted` | A watchfolder is created, changes or is deleted. `watchfolder:updated` is also sent after every scan. |
| `webhook:created`, `webhook:updated`, `webhook:deleted` | A global webhook is created, changes or is deleted. |
| `webhookExecution:created` | FFmate has delivered a webhook. |
| `client:updated` | An FFmate instance sends its heartbeat. |
| `log:created` | FFmate writes a log line. The payload is the log line as text. |

In a [cluster](/docs/clustering.md), every FFmate instance sends the updates of all FFmate instances, except `log:created`, which only contains the logs of the FFmate instance the connection goes to.

### Metrics

FFmate exposes metrics for a **Prometheus server** at **`GET /metrics`**, for example `http://localhost:3000/metrics`. If FFmate runs with [`--basic-auth`](/docs/flags.md#basic-auth), `/metrics` is protected too: Prometheus has to send either the username and password or an [API key](/docs/api-keys.md) in the `X-API-Key` header.

Counters end in `_total`. They count only the events of the FFmate instance that answers and start from `0` every time it starts. In a [cluster](/docs/clustering.md), scrape every FFmate instance. The `ffmate_cluster_` metrics that don't end in `_total` are the exception: FFmate reads them from the database, so every FFmate instance that shares a database reports the same values. Combine them with `max`, not `sum`, for example `max without(instance) (ffmate_cluster_tasks)`.

Besides the metrics below, `/metrics` also has the standard `go_` and `process_` metrics of the Go runtime.

*   **FFmate Instance**
    *   `ffmate_info{version, identifier, cluster}` – Always `1`. The `version` and `identifier` labels hold the FFmate version and the [`--identifier`](/docs/flags.md#identifier).
    *   `ffmate_tasks_running` – Tasks this FFmate instance is processing right now.
    *   `ffmate_tasks_max_concurrent` – The value of [`--max-concurrent-tasks`](/docs/flags.md#max-concurrent-tasks).
    *   `ffmate_ffmpeg_available` – `1` if FFmate found FFmpeg, otherwise `0`.
    *   `ffmate_instance_labels{label}` – Always `1`, once for each label set with [`--labels`](/docs/flags.md#labels).

*   **Tasks and Batches**
    *   `ffmate_tasks_created_total{source}` – Tasks created, by `source`: `api` or `watchfolder`. Tasks from the [MCP server](/docs/mcp.md) count as `api`.
    *   `ffmate_tasks_deleted_total`, `ffmate_tasks_canceled_total` and `ffmate_tasks_restarted_total` – Tasks deleted, canceled and restarted.
    *   `ffmate_tasks_finished_total{result, source}` – Tasks that ended, by `result` and `source`. `result` is `success`, `error` or `canceled`. A task with `retries` counts once, after its last try.
    *   `ffmate_tasks_failed_total{stage}` – Failed tasks, by the `stage` they failed in: `pre_processing`, `setup`, `ffmpeg`, `post_processing` or `interrupted`. `interrupted` counts tasks set to `DONE_ERROR` because their FFmate instance stopped unexpectedly.
    *   `ffmate_tasks_retried_total` – Automatic retries of failed tasks.
    *   `ffmate_tasks_updated_total` – Tasks set to `DONE_ERROR` after their FFmate instance stopped unexpectedly, plus every retry of a failed task. Other status changes and progress updates aren't counted.
    *   `ffmate_task_duration_seconds{result}` – Histogram of how long tasks took from start to end, by `result`.
    *   `ffmate_task_queue_wait_seconds` – Histogram of how long tasks waited in the queue before this FFmate instance started them.
    *   `ffmate_batches_created_total` and `ffmate_batches_finished_total` – Batches created, and batches whose tasks have all ended.
    *   `ffmate_batch_duration_seconds` – Histogram of how long [batches](/docs/tasks.md#submitting-multiple-tasks-as-a-batch) took, from creating the batch to the end of its last task.
    *   `ffmate_input_bytes_total` and `ffmate_output_bytes_total` – Size of the input and output files of successful tasks, in bytes. URLs and image sequences aren't counted.

*   **FFmpeg**
    *   `ffmate_ffmpeg_speed_ratio` – Histogram of the encoding speed of finished FFmpeg commands. `1` is realtime, `2` is twice as fast.
    *   `ffmate_ffmpeg_media_seconds_total` – Seconds of media FFmpeg processed.
    *   `ffmate_ffmpeg_wall_seconds_total` – Seconds FFmpeg ran.
    *   `ffmate_ffmpeg_cpu_seconds_total` – Seconds of CPU time FFmpeg used. Divided by the seconds FFmpeg ran, it shows how many CPU cores FFmpeg keeps busy.
    *   `ffmate_ffmpeg_max_rss_bytes` – Histogram of the most memory each FFmpeg command used, in bytes. Not available on Windows.
    *   `ffmate_ffmpeg_exit_codes_total{code}` – Exit codes of FFmpeg. `0` means success, `canceled` a canceled task, and `-1` that FFmpeg couldn't start or was stopped from outside FFmate.

*   **Pre- and Post-Processing**
    *   `ffmate_processing_runs_total{stage, result}` – Script runs, by `stage` and `result`. `stage` is `pre` or `post`, `result` is `success` or `error`.
    *   `ffmate_processing_duration_seconds{stage}` – Histogram of how long the scripts ran.
    *   `ffmate_processing_script_exit_codes_total{stage, code}` – Exit codes of the scripts. `-1` means the script couldn't start or was stopped.

*   **Presets, Watchfolders and Webhooks**
    *   `ffmate_presets_created_total`, `ffmate_presets_updated_total` and `ffmate_presets_deleted_total`, and the same three for `watchfolders` and `webhooks`, for example `ffmate_webhooks_created_total`.
    *   `ffmate_watchfolder_scans_total{watchfolder, result}` – Watchfolder scans, by the `name` of the watchfolder and `result`: `success` or `error`.
    *   `ffmate_watchfolder_scan_duration_seconds{watchfolder}` – Histogram of how long a scan took, by watchfolder.
    *   `ffmate_watchfolder_files_queued_total{watchfolder}` – Files picked up, one task each, by watchfolder.
    *   `ffmate_watchfolder_files_pending{watchfolder}` – Files that wait for their [`growthChecks`](/docs/watchfolder.md#watchfolder-properties) to finish, by watchfolder.
    *   `ffmate_webhooks_fired_total{kind}` – Webhooks fired, by `kind`: `global` or `direct`.
    *   `ffmate_webhook_delivery_attempts_total{status}` – Delivery tries, by the receiver's status class: `2xx`, `3xx`, `4xx`, `5xx`, or `error` when no response came back.
    *   `ffmate_webhook_deliveries_total{event, result}` – Deliveries that ended, by `event` and `result`: `success`, or `failed` after all retries.
    *   `ffmate_webhook_delivery_attempt_duration_seconds` – Histogram of how long one delivery try took.

*   **REST API**
    *   `ffmate_http_request_duration_seconds{method, route, code}` – Histogram of request durations, by HTTP method, endpoint and status code. All requests to an endpoint with a `uuid` are counted together, for example as `/api/v1/tasks/{uuid}`. Requests to a path that doesn't exist count as `unmatched`. Requests rejected with `401` are counted too.
    *   `ffmate_http_requests_in_flight` – Requests FFmate is answering right now.

*   **WebSocket**
    *   `ffmate_websocket_connections` – Open WebSocket connections.
    *   `ffmate_websocket_connects_total` and `ffmate_websocket_disconnects_total` – WebSocket connections opened and closed.
    *   `ffmate_websocket_messages_sent_total` – Messages sent to WebSocket connections.
    *   `ffmate_websocket_broadcasts_dropped_total{queue}` – Updates dropped because a queue was full, by `queue`: `local` or `cluster`.

*   **Database**
    *   `ffmate_db_query_duration_seconds{query}` – Histogram of how long three database queries took, by `query`. `queue_poll` looks for the next queued tasks, `cluster_state` reads the values of the `ffmate_cluster_` metrics, and `cleanup` finds tasks whose FFmate instance stopped unexpectedly and sets them to `DONE_ERROR`.

*   **Cluster**
    *   `ffmate_cluster_tasks{status}` – Tasks in the database, by `status`, for example `ffmate_cluster_tasks{status="QUEUED"}`.
    *   `ffmate_cluster_clients{state}` – FFmate instances in the database, by `state`: `online`, `offline` or `stopped`. An FFmate instance that was shut down is `stopped`. One that disappears without being shut down is `offline` after 60 seconds and `stopped` after 7 days. An alert on `offline` therefore stays quiet when an FFmate instance is shut down for maintenance.
    *   `ffmate_cluster_client_last_seen_timestamp_seconds{identifier}` – When each FFmate instance last sent its heartbeat, as a Unix timestamp. Only FFmate instances seen in the last 7 days.
    *   `ffmate_cluster_client_max_concurrent_tasks{identifier}` – The value of `--max-concurrent-tasks` of each online FFmate instance. The sum is the number of tasks the cluster can run at the same time.
    *   `ffmate_cluster_tasks_queued_by_priority{priority}` – `QUEUED` tasks, by `priority`: `low` is below 50, `normal` is 50 to 89, `high` is 90 and above.
    *   `ffmate_cluster_tasks_queued_by_label{label}` – `QUEUED` tasks, by label. A task with several labels counts once for each. `none` counts tasks without labels.
    *   `ffmate_cluster_oldest_queued_task_age_seconds` – How long the task that has waited longest has been `QUEUED`. `0` if no task is queued.
    *   `ffmate_cluster_state_errors_total` – Failed database queries for the `ffmate_cluster_` metrics.
    *   `ffmate_cluster_notifications_sent_total`, `ffmate_cluster_notifications_received_total`, `ffmate_cluster_notification_errors_total{step}`, `ffmate_cluster_notification_bytes_total{direction}` and `ffmate_cluster_listener_events_total{event}` – Updates the FFmate instances of a cluster send each other through PostgreSQL. With SQLite, they stay at `0`.

#### Example
```plain
# HELP ffmate_tasks_finished_total Number of tasks that reached a final state, counted by the instance that set it
# TYPE ffmate_tasks_finished_total counter
ffmate_tasks_finished_total{result="success",source="api"} 18
ffmate_tasks_finished_total{result="error",source="api"} 2
# HELP ffmate_cluster_tasks Number of tasks in the database by status (same value on every instance sharing the database)
# TYPE ffmate_cluster_tasks gauge
ffmate_cluster_tasks{status="QUEUED"} 4
ffmate_cluster_tasks{status="RUNNING"} 3
# HELP ffmate_http_request_duration_seconds Duration of HTTP requests by method, route template and status code
# TYPE ffmate_http_request_duration_seconds histogram
ffmate_http_request_duration_seconds_count{code="200",method="GET",route="/api/v1/tasks/{uuid}"} 7
```
