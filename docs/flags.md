---
title: "FFmate Command-Line Flags"
outline: [2, 3]
description: "Every FFmate command and flag: server options such as port, database, labels and basic auth, and the service, prune, backup, mcp, update and version commands."
---

# Command-Line Interface (CLI)

The **command-line interface** in FFmate lets you start and update FFmate, back up its data and connect AI agents. Every command follows the pattern `ffmate [command] [flags]`:

* `server:` This is the main command that runs FFmate.
* `mcp:` Starts the [Model Context Protocol (MCP) server](/docs/mcp.md) with `ffmate mcp stdio` or `ffmate mcp http`, so AI agents can control a running FFmate instance.
* `backup:` `ffmate backup export` saves tasks, presets, watchfolders, webhooks and API keys to a JSON file and `ffmate backup restore` restores them, either to the same system or to another FFmate instance.
* `prune:` Removes old tasks and other data from the database, so it doesn't keep growing.
* `service:` Installs FFmate as a service that runs in the background and starts with the computer.
* `update:` This is a utility command used to check for and install new versions of the FFmate binary.
* `version:` This is a simple utility command that prints the currently installed version number.

To see all commands and their flags, run:  
```bash
ffmate --help
ffmate <command> --help
```

## Server Command Flags

The `server` command starts FFmate. All flags listed in this section are specific to this command and allow you to configure everything from ports, database path, logging, and other configuration options.

### `--ffmpeg` {#ffmpeg}

*   **Syntax:** `--ffmpeg <path>` or `--ffmpeg="<path>"`
*   **Purpose:** Set the path to the `ffmpeg` executable.
*   **Value:** The full path to your `ffmpeg` binary.
*   **Default:** `ffmpeg` (assumes `ffmpeg` is in your system's `PATH`).
*   **Example:** `ffmate server --ffmpeg="/usr/local/bin/ffmpeg"`

### `--host` {#host}

*   **Syntax:** `--host <address>` or `--host="<address>"`
*   **Purpose:** Sets the network interface FFmate listens on.
*   **Value:** An IP address or hostname. Use `127.0.0.1` to only accept connections from the same machine.
*   **Default:** `0.0.0.0`. FFmate listens on all network interfaces, so other machines can reach it.
*   **Example:** `ffmate server --host="127.0.0.1"`

::: danger Anyone who can reach FFmate can run commands on this machine
With the default `0.0.0.0` and no `--basic-auth`, FFmate accepts API requests from any machine that can reach its port, without a password. Tasks and presets can define a [`scriptPath`](/docs/pre-post-processing.md), which FFmate runs as a system command. So anyone with network access can run any command, with the same permissions as the FFmate process.

* Only using FFmate on this machine? Use `--host 127.0.0.1`.
* Need access from other machines? Enable `--basic-auth`, and only allow the machines that need it through your firewall.
* Never expose FFmate directly to the internet.
* Run FFmate as a dedicated user without admin or `root` rights, so scripts can only touch what that user can.
:::

### `--basic-auth` {#basic-auth}

*   **Syntax:** `--basic-auth <username:password>` or `--basic-auth="<username:password>"`
*   **Purpose:** Protects the API, Web UI, WebSocket and `/metrics` with HTTP basic authentication.
*   **Value:** `username:password`. Everything after the first `:` is the password. FFmate exits on startup if the value has no `:`.
*   **Default:** Disabled (no authentication).
*   **Example:** `ffmate server --basic-auth="USERNAME:PASSWORD"`
*   **What's protected:** the API, Web UI, WebSocket (`/api/v1/ws`) and `/metrics`. Requests without valid credentials get `401 Unauthorized`. `/health`, `/api/v1/version` and the Swagger UI stay open without credentials.
*   **Calling the API:** send the credentials with every request, e.g. `curl -u USERNAME:PASSWORD http://ffmate-host:3000/api/v1/tasks`.
*   **API keys:** scripts and applications can send an [API key](/docs/api-keys.md) in the `X-API-Key` header instead of using basic auth. API keys only work with `--basic-auth`.
*   **Health checks and monitoring:** Docker or Kubernetes health checks and load balancers can call `/health` without credentials. The Prometheus scrape config needs them for `/metrics` (`basic_auth`).
*   **Clusters:** set `--basic-auth` on **every** FFmate instance. All FFmate instances share one database, so a task created through one unprotected FFmate instance can be picked up by any other.

::: warning Basic auth doesn't encrypt anything
FFmate serves plain HTTP, so the username and password travel unencrypted. If traffic leaves the machine, run FFmate with `--host 127.0.0.1` behind a reverse proxy that serves HTTPS, for example [nginx](https://nginx.org/), [Caddy](https://caddyserver.com/) or [Traefik](https://doc.traefik.io/traefik/).
:::

::: info Note
The Web UI receives live updates over a WebSocket connection (`/api/v1/ws`), so your proxy must allow WebSocket connections. Caddy and Traefik do this automatically; nginx needs [extra configuration](https://nginx.org/en/docs/http/websocket.html).
:::

### `--port` {#port}

*   **Syntax:** `--port <port_number>` or `--port="<port_number>"`
*   **Purpose:** Sets the port number on which the FFmate server (API and Web UI) will listen.
*   **Value:** A valid port number.
*   **Default:** `3000`
*   **Example:** `ffmate server --port="8080"`

### `--database` {#database}

* **Syntax:** `--database <value>` or `--database="<value>"`
* **Purpose:** Sets where FFmate stores its data (tasks, presets, webhooks, etc.). FFmate supports **SQLite** for standalone instances (default out of the box) and **PostgreSQL** for clustered setups.
* **Value:**
  * **SQLite file path:** FFmate uses SQLite out of the box. By default, the database is created at:

      * Windows: `%APPDATA%\ffmate\db.sql`
      * macOS/Linux: `~/.ffmate/db.sqlite`
      * Docker: `/app/db/sqlite.db`

      You can specify an alternative location by passing the full file path with `--database`.

  * **Examples:**

      ```
      # Unix example
      FFmate server --database="~/ffmate/data/production.sqlite"

      # Windows example
      FFmate server --database="C:\Users\YourName\AppData\Roaming\ffmate\data.sqlite"
      ```

  * **In memory:** With `--database=":memory:"`, FFmate keeps the SQLite database in memory and writes no file. All tasks, presets, watchfolders and webhooks are gone when FFmate stops. For example, a quick test then leaves no database file behind.

  * **PostgreSQL URI:** FFmate supports **PostgreSQL** for clusters of several FFmate instances. If you pass a `URI` starting with `postgresql://` to `--database`, FFmate automatically switches into **cluster mode**, allowing all FFmate instances to share the same database.
  
  * **Connection URI:**

      ```
      postgresql://user:password@host:port/dbname?options
      ```

      * `port` is optional and defaults to `5432`.
      * `options` are optional PostgreSQL connection parameters written as `key=value`, for example `sslmode=require` or `connect_timeout=10`. FFmate passes them to the PostgreSQL driver as they are.
      * Several options are joined with `&`.

      ```
      # Single option
      postgresql://ffuser:ffpass@db.internal/ffmatedb?sslmode=require

      # Several options
      postgresql://ffuser:ffpass@db.internal:6432/ffmatedb?sslmode=require&connect_timeout=10
      ```

      ::: tip
      If your password contains special characters such as `@`, `:`, `/` or `?`, URL-encode them (for example, `@` becomes `%40`).
      :::

      ::: info
      The PostgreSQL database must exist before connecting an FFmate instance to it. FFmate will create the required tables and schema at startup if they are not already present
      :::

  * **Example:**

      ```
      ffmate server --database="postgresql://ffuser:ffpass@localhost:5432/ffmatedb"
      ```

### `--identifier` {#identifier}

*   **Syntax:** `--identifier <name>` or `--identifier="<name>"`
*   **Purpose:** Assigns a unique name to an FFmate instance. This is essential in a cluster setup to tell the FFmate instances apart. The Web UI shows which FFmate instance is running each task.
*   **Value:** A string representing the unique name for the instance.
*   **Default:** The machine's hostname.
*   **Example:** `ffmate server --identifier="ffmate-a"`

### `--labels` {#labels}

*   **Syntax:** `--labels <label,label,...>` or `--labels="<label,label,...>"`
*   **Purpose:** Controls which tasks and watchfolders the FFmate instance processes. For example, in a [cluster](/docs/clustering.md), GPU encoding tasks can be limited to the FFmate instance whose machine has a graphics card.

    A label is a short tag such as `gpu`, `4k` or `office-berlin`. This flag sets the labels of the **FFmate instance**. [Tasks](/docs/tasks.md), [presets](/docs/presets.md) and [watchfolders](/docs/watchfolder.md) get labels through their `labels` field. An FFmate instance only processes tasks and watchfolders whose labels match its own.
*   **Value:** One or more labels, separated by commas. For example: `--labels="gpu,4k"`.
*   **Default:** No labels.
*   **Example:** Two FFmate instances, where only one machine has an NVIDIA graphics card:

    ```bash
    # FFmate instance A (machine with the graphics card)
    ffmate server --labels="gpu"

    # FFmate instance B (regular machine)
    ffmate server
    ```

    A task labelled `gpu` only runs on FFmate instance A. Tasks without labels run on whichever FFmate instance is free.
*   **How matching works:**
    * Tasks and watchfolders **without** labels are processed by any FFmate instance.
    * Tasks and watchfolders **with** labels are only processed by an FFmate instance that has at least one of those labels.
    * An FFmate instance **without** labels only processes tasks and watchfolders that have no labels.
    * A task without its own labels inherits the labels of its preset.
    * A watchfolder is only watched by FFmate instances with a matching label. This is useful when the folder only exists on some machines.
    * Labels on tasks, presets and watchfolders can use `*` as a wildcard. For example, `gpu-*` matches an FFmate instance labelled `gpu-nvidia` or `gpu-amd`.

### `--max-concurrent-tasks` {#max-concurrent-tasks}

*   **Syntax:** `--max-concurrent-tasks <number>` or `--max-concurrent-tasks="<number>"`
*   **Purpose:** Sets the maximum number of `ffmpeg` tasks that FFmate will run simultaneously.
*   **Value:** A positive integer.
*   **Default:** `3`
*   **Example:** `ffmate server --max-concurrent-tasks="5"` (allows up to 5 tasks to run at once)

### `--send-telemetry` {#send-telemetry}

*   **Syntax:** `--send-telemetry <true|false>` or `--send-telemetry=<true|false>`
*   **Purpose:** Enables or disables the sending of anonymous usage telemetry data to `telemetry.FFmate.io`.
*   **Value:** `true` or `false`.
*   **Default:** `true` (telemetry is enabled).
*   **Example:** `ffmate server --send-telemetry=false`

### `--no-ui` {#no-ui}

*   **Syntax:** `--no-ui`
*   **Purpose:** Prevents FFmate from automatically opening the Web UI in your default web browser when the server starts.
*   **Default:** `false` (The UI is opened by default when running on a desktop OS).
*   **Example:** `ffmate server --no-ui`

### `--debug` {#debug}

* **Syntax:** `--debug <namespaces>` or `-d <namespaces>`
* **Purpose:** FFmate uses a **namespace system** instead of classic levels (INFO, DEBUG, ERROR). It’s built on our own lightweight Go library, [yosev/debugo](https://github.com/yosev/debugo), inspired by the popular [debug-js](https://github.com/debug-js/debug) package. This gives you fine-grained control over which parts of the app produce logs.  
* **Default:** `info:?,warn:?,error:?`.
* **Example:**

  ```bash
  ffmate server --debug="*:task,*:watchfolder"
  ```
The full debugging guide can be found in the [debugging documentation](/docs/debugging.md).

## MCP Command

The `mcp` command starts the [MCP server](/docs/mcp.md). It has two subcommands: `ffmate mcp stdio` for AI applications that start the MCP server themselves, and `ffmate mcp http` for AI applications that connect over HTTP. The MCP server doesn't run tasks. It passes every request on to the FFmate instance that `--server` points to.

### `--server` {#mcp-server}

*   **Syntax:** `--server <url>` or `--server="<url>"`
*   **Purpose:** Sets the FFmate instance the MCP server connects to. This flag is mandatory for both subcommands.
*   **Value:** The URL of the FFmate instance, starting with `http://` or `https://`.
*   **Default:** None. Without it, the command ends with `required flag(s) "server" not set`.
*   **Example:** `ffmate mcp stdio --server="http://localhost:3000"`

### `--basic-auth` {#mcp-basic-auth}

*   **Syntax:** `--basic-auth <credentials>` or `--basic-auth="<credentials>"`
*   **Purpose:** Sets the credentials `ffmate mcp stdio` uses for an FFmate instance that runs with [`--basic-auth`](#basic-auth).
*   **Value:** Either `username:password` or an [API key](/docs/api-keys.md).
*   **Default:** No credentials.
*   **Example:** `ffmate mcp stdio --server="http://localhost:3000" --basic-auth="USERNAME:PASSWORD"`

`ffmate mcp http` doesn't have this flag. It takes the credentials from each request. See [Connecting over HTTP](/docs/mcp.md#connecting-over-http).

### `--host` {#mcp-host}

*   **Syntax:** `--host <address>` or `--host="<address>"`
*   **Purpose:** Sets the network interface `ffmate mcp http` listens on.
*   **Value:** An IP address or hostname.
*   **Default:** `127.0.0.1`. Only AI applications on the same computer can connect.
*   **Example:** `ffmate mcp http --server="http://localhost:3000" --host="0.0.0.0"`

### `--port` {#mcp-port}

*   **Syntax:** `--port <number>`
*   **Purpose:** Sets the port `ffmate mcp http` listens on.
*   **Value:** A port number.
*   **Default:** `3001`. The MCP server is reachable at `http://127.0.0.1:3001/mcp`.
*   **Example:** `ffmate mcp http --server="http://localhost:3000" --port 3100`

### `--allow-origin` {#mcp-allow-origin}

*   **Syntax:** `--allow-origin <address>`
*   **Purpose:** Lets a website connect to `ffmate mcp http` from the browser. AI agents that don't run in a browser don't need it.
*   **Value:** The address of the website, for example `https://agent.example.com`. Repeat the flag for more than one website.
*   **Default:** None. Requests from other websites are rejected with `403`.
*   **Example:** `ffmate mcp http --server="http://localhost:3000" --allow-origin="https://agent.example.com"`

The `mcp` command also accepts [`--debug`](#debug), for example `--debug="*:mcp"`.

## Backup Command

The `backup` command saves the data of an FFmate database to a JSON file and restores it from that file, for example to move FFmate to another server or from SQLite to [PostgreSQL](/docs/clustering.md). A backup holds tasks, presets, watchfolders, webhooks, [webhook logs](/docs/webhooks.md#webhook-logs) and [API keys](/docs/api-keys.md). Settings aren't part of it. The command has two subcommands, `ffmate backup export` and `ffmate backup restore`.

### `ffmate backup export` {#backup-export}

Writes a backup of the database to a file. The export can run while FFmate is running:

```bash
ffmate backup export backup.json --database="~/.ffmate/db.sqlite"
```

With `-` as the path, the backup goes to the terminal output, for example to compress it: `ffmate backup export - | gzip > backup.json.gz`. A path that points to the SQLite database itself is refused with `the backup path must not be the database or one of its files`.

### `--include` {#backup-include}

*   **Syntax:** `--include <sections>` or `--include="<sections>"`
*   **Purpose:** Sets which data `ffmate backup export` writes. For example, `--include="presets,watchfolders,webhooks"` saves the setup without the task history.
*   **Value:** One or more of `tasks`, `presets`, `watchfolders`, `webhooks`, `webhookExecutions` and `apiKeys`, separated by commas. Any other name ends the command with `unknown backup section`. With `tasks`, the backup also holds the FFmate instances that ran those tasks.
*   **Default:** Everything.
*   **Example:** `ffmate backup export setup.json --include="presets,webhooks"`

### `ffmate backup restore` {#backup-restore}

Writes the data of a backup into the database. Stop every FFmate instance that uses the database first:

```bash
ffmate backup restore backup.json --database="~/.ffmate/db.sqlite"
```

With `-` as the path, the backup is read from the terminal input, for example `gunzip -c backup.json.gz | ffmate backup restore -`.

A record with the same `uuid` as one in the database replaces it. Everything else in the database stays, including data the backup doesn't contain. If one record can't be restored, nothing is restored. API keys from a backup keep working. A task that was running when the backup was made is set to `DONE_ERROR` with the error `client not available after restore`.

### `--database` {#backup-database}

*   **Syntax:** `--database <value>` or `--database="<value>"`
*   **Purpose:** Sets the database `ffmate backup export` reads from and `ffmate backup restore` writes to.
*   **Value:** A SQLite file path or a PostgreSQL URI, the same as [`--database`](#database) of the `server` command. `ffmate backup restore` creates a SQLite database that doesn't exist yet. `ffmate backup export` ends with `database not found` instead.
*   **Default:** The default SQLite database: `~/.ffmate/db.sqlite` on macOS and Linux, `%APPDATA%\ffmate\db.sql` on Windows.
*   **Example:** `ffmate backup restore backup.json --database="postgresql://user:password@localhost:5432/ffmate"`

## Prune Command

By default, FFmate keeps deleted tasks, presets, watchfolders and webhooks in the database, even though they no longer show up in the API or the Web UI. The `prune` command removes them for good, so the database doesn't keep growing:

```bash
ffmate prune all
```

FFmate shows how many records it removed, for example `tasks: 12 removed`.

To remove specific entities, use `tasks`, `presets`, `watchfolders` or `webhooks`, or combine them, for example:

```bash
ffmate prune tasks presets
```

To also remove finished tasks and [webhook logs](/docs/webhooks.md#webhook-logs), add the `--all` flag:

```bash
ffmate prune tasks webhook-logs --all
```

To keep recent records, use the `--older-than` flag. For example, this command keeps everything from the last 30 days:

```bash
ffmate prune tasks webhook-logs --all --older-than 30d
```

::: warning Pruned records can't be restored
Run the command with `--dry-run` first to see how many records it would remove. Before you use `--all`, you can save finished tasks and webhook logs with [`ffmate backup export`](#backup-export). A backup doesn't include tasks, presets, watchfolders and webhooks that were already deleted.
:::

### `--all` {#prune-all}

*   **Syntax:** `--all`
*   **Purpose:** Removes every finished task and every webhook log from the database. Without this flag, `ffmate prune tasks` only removes tasks that were deleted in the Web UI or through the API. Tasks that are queued, running or waiting for a retry always stay.
*   **Default:** Disabled.
*   **Example:** `ffmate prune tasks --all`

### `--older-than` {#prune-older-than}

*   **Syntax:** `--older-than <age>`
*   **Purpose:** Keeps everything newer than this age in the database. For example, `ffmate prune tasks --older-than 30d` keeps all tasks from the last 30 days. The age counts from the time a task finished, or from the time it was deleted in the Web UI or through the API.
*   **Value:** Days or hours, for example `30d` or `72h`.
*   **Default:** None.
*   **Example:** `ffmate prune tasks --older-than 30d`

### `--dry-run` {#prune-dry-run}

*   **Syntax:** `--dry-run`
*   **Purpose:** Shows how many tasks, presets, watchfolders, webhooks and webhook logs `ffmate prune` would remove from the database, without removing them. For example, FFmate shows `tasks: 12 would be removed`.
*   **Default:** Disabled.
*   **Example:** `ffmate prune tasks --dry-run`

### `--database` {#prune-database}

*   **Syntax:** `--database <value>` or `--database="<value>"`
*   **Purpose:** Sets the database to clean up.
*   **Value:** A SQLite file path or a PostgreSQL URI, the same as [`--database`](#database) of the `server` command. In a [cluster](/docs/clustering.md), run the command once, because all FFmate instances share the database.
*   **Default:** The default SQLite database: `~/.ffmate/db.sqlite` on macOS and Linux, `%APPDATA%\ffmate\db.sql` on Windows.
*   **Example:** `ffmate prune all --database="postgresql://user:password@localhost:5432/ffmate"`

## Service Command

The `service` command installs FFmate as a service, so it runs in the background and starts with the computer. No terminal has to stay open. It uses systemd on Linux, launchd on macOS and the service manager on Windows. For example, to install the service on port `8080` and start it right away:

```bash
sudo ffmate service install --start -- --port 8080 --database "/srv/ffmate/db.sqlite"
```

Everything after `--` is a flag of the [`server` command](#server-command-flags). After the command, `ffmate service status` shows `running`, and the Web UI is at `http://localhost:8080/ui`.

On Windows, run `ffmate service install --start -- --port 8080` in a terminal opened as administrator.

The `service` command has six subcommands:

- **`ffmate service install`** – Installs the service.
- **`ffmate service start`**, **`stop`** and **`restart`** – Start, stop and restart the service.
- **`ffmate service status`** – Shows whether the service is `running`, `stopped` or `not installed`.
- **`ffmate service uninstall`** – Stops and removes the service. The database stays.

To change the flags of the server, uninstall the service and install it again with the new ones.

::: tip Set the path to FFmpeg on macOS
A service on macOS doesn't find FFmpeg installed with Homebrew by itself. Add its path after `--`, for example `--ffmpeg /opt/homebrew/bin/ffmpeg`. `which ffmpeg` prints the path.
:::

### `--user` {#service-user}

*   **Syntax:** `--user`
*   **Purpose:** Installs the service for the current user, without `sudo`. FFmate then runs with the permissions of that user instead of as `root`, and starts when the user logs in. We recommend it when tasks only need files this user can open. Add `--user` to every other `ffmate service` command too, for example `ffmate service status --user`.
*   **Default:** Disabled. The service belongs to the system and starts with the computer.
*   **Example:** `ffmate service install --user --start -- --port 8080`

`--user` isn't available on Windows. On Linux, `sudo loginctl enable-linger <username>` makes the service start with the computer, before the user logs in.

### `--start` {#service-start}

*   **Syntax:** `--start`
*   **Purpose:** Starts the service right after `ffmate service install`.
*   **Default:** Disabled. The service starts with `ffmate service start` or the next time the computer starts.
*   **Example:** `ffmate service install --user --start`

### Reading the Log of the Service {#service-log}

The log messages of FFmate, for example why it didn't start, are in a different place on each OS:

| Service | Linux | macOS |
| --- | --- | --- |
| Installed with `sudo ffmate service install` | `journalctl -u ffmate` | `/var/log/ffmate.out.log` and `/var/log/ffmate.err.log` |
| Installed with `ffmate service install --user` | `journalctl --user -u ffmate` | `~/Library/Logs/ffmate.out.log` and `~/Library/Logs/ffmate.err.log` |

## Update Command

Checks for and applies new versions of the FFmate binary.  

* **Purpose:** Keep FFmate up to date with the latest release.  
* **Flags:**  
  * `--dry` — checks for updates without installing them.  
    * **Result:** Prints either `no newer version found` or `found newer version: X.Y.Z`. The binary itself is not modified.  
  * `--dev` — uses the **development** update channel instead of the stable one. Dev builds (for example `2.1.0-dev-19`) contain features that haven't been released yet and may be unstable. Don't use them in production.
    * Combine it with `--dry` to only check: `ffmate update --dev --dry`.  

* **Default behavior:**  
  If a newer version is available, FFmate downloads and replaces its own binary. You’ll see a success message, and you’ll need to restart the application to use the new version.  

**Examples:**  
```bash
# Check if an update is available (no install)  
ffmate update --dry  
```

```bash
# Check for and apply the update if one is found  
ffmate update
```

::: info Package manager installs aren't replaced
`ffmate update` doesn't replace FFmate installed with Homebrew, Nix, Snap or a `.deb` or `.rpm` package. It prints the newer version and `please use your package manager to update ffmate`, so update with the package manager, for example `brew upgrade ffmate`.

If you downloaded `ffmate` into `/usr/bin`, the `ffmate update` command will not replace it. To use `ffmate update`, move `ffmate` to `/usr/local/bin` instead.
:::

## Version Command

Prints the currently installed FFmate version and exits.  

* **Purpose:** Quickly check which version of FFmate you’re running.  
* **Flags:** None  
* **Result:** Prints a single line to the console.  

**Example:**  
```bash
ffmate version
Output:
version: 2.4.0
```