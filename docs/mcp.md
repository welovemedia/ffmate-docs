---
title: "FFmate MCP Server: Connect AI Assistants to FFmate"
description: "The FFmate MCP server lets AI assistants and agents create and follow FFmpeg tasks and manage presets, watchfolders and webhooks, over stdio or HTTP."
---

# MCP Server

The **MCP server** connects AI assistants and agents directly to FFmate, so they can transcode media, manage presets and set up watchfolders through natural language. With 35 tools covering the full FFmate API, an agent can create, follow, cancel and restart tasks, submit batches, manage presets, watchfolders and webhooks, and see which FFmate instances are in a cluster. On an FFmate instance with [`--basic-auth`](/docs/flags.md#basic-auth) turned on, each agent can get its own [API key](/docs/api-keys.md) that limits what it is allowed to do.

Whether the agent runs in [Claude](https://claude.ai), [ChatGPT](https://chatgpt.com), [Grok Build](https://docs.x.ai/build/overview) or any other AI application that supports [MCP](https://modelcontextprotocol.io), the MCP server takes care of the connection to FFmate, the credentials and the progress updates, so the agent can focus on the work. Setup takes a few minutes. In Claude Desktop, install the [MCP bundle](#installing-the-mcp-bundle) and enter the address of the FFmate instance. Other AI applications start the MCP server with a [short configuration](#connecting-with-stdio) or connect to it [over HTTP](#connecting-over-http).

The MCP server is part of FFmate and starts with the `ffmate mcp` command. It doesn't run tasks itself. It passes every request on to the REST API of a running FFmate instance.

An AI application connects to the MCP server in one of two ways:

| Command | How the AI application connects | For example |
| --- | --- | --- |
| `ffmate mcp stdio` | The AI application starts the MCP server itself, on the same computer. | A desktop application such as Claude Desktop |
| `ffmate mcp http` | The MCP server keeps running, and AI applications connect to `http://127.0.0.1:3001/mcp`. | An agent that connects over HTTP |

If the FFmate instance runs with [`--basic-auth`](/docs/flags.md#basic-auth), the MCP server needs basic auth credentials or an [API key](/docs/api-keys.md). For example, an assistant that only reports on the queue gets an API key with `read` access. It can list tasks but not create or delete them.

In a [cluster](/docs/clustering.md), `--server` points to one of the FFmate instances. Tasks created through the MCP server are picked up by any FFmate instance in the cluster.

::: info Note
An assistant with `write` access can create tasks, presets and watchfolders, and these can run commands on the computer FFmate runs on. Only give `write` access to assistants that are allowed to do that.
:::

## Connecting with stdio

With `ffmate mcp stdio`, the AI application starts the MCP server and exchanges messages with it through standard input and output. Claude Desktop and Cursor, for example, take a configuration like this one:

```json
{
  "mcpServers": {
    "ffmate": {
      "command": "ffmate",
      "args": ["mcp", "stdio", "--server=http://localhost:3000"]
    }
  }
}
```

`command` is the path to the `ffmate` binary. The command has two flags:

- **`--server`** *[mandatory]* – The URL of the FFmate instance, starting with `http://` or `https://`. For example: `--server=http://localhost:3000`.
- **`--basic-auth`** *[optional]* – The credentials for an FFmate instance that runs with `--basic-auth`: either `username:password` or an API key. Default: no credentials.

The same configuration for an FFmate instance that runs with `--basic-auth`, with an API key:

```json
{
  "mcpServers": {
    "ffmate": {
      "command": "ffmate",
      "args": [
        "mcp",
        "stdio",
        "--server=http://localhost:3000",
        "--basic-auth=ffm_f2paiZBrDmnXE3TOTSNMatx1nvdxglc5DiNGGuWXf7A"
      ]
    }
  }
}
```

### Installing the MCP Bundle

Every FFmate release has an MCP bundle for each operating system. An MCP bundle is a `.mcpb` file that contains FFmate and the stdio configuration. AI applications that support MCP bundles, for example Claude Desktop, install it without a configuration file:

- [macOS – Apple Silicon (arm64)](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Darwin_arm64.mcpb)
- [macOS – Intel (x86_64)](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Darwin_x86_64.mcpb)
- [Windows – AMD64](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Windows_x86_64.mcpb)
- [Windows – ARM64](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Windows_arm64.mcpb)
- [Linux – ARM64](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Linux_arm64.mcpb)
- [Linux – x86_64](https://github.com/welovemedia/ffmate/releases/latest/download/ffmate_Linux_x86_64.mcpb)

The MCP bundle has two settings:

- **ffmate server** – The URL of the FFmate instance. Default: `http://localhost:3000`.
- **Credentials** – Only for an FFmate instance that runs with `--basic-auth`: either `username:password` or an API key.

::: info Note
The MCP bundle doesn't start an FFmate instance. An FFmate instance must already be running at the URL in **ffmate server**.
:::

## Connecting over HTTP

To run the MCP server for AI applications that connect over HTTP, start it with `ffmate mcp http`:

```sh
ffmate mcp http --server=http://localhost:3000
```

The MCP server listens on `http://127.0.0.1:3001/mcp`. The command has three flags:

- **`--server`** *[mandatory]* – The URL of the FFmate instance, starting with `http://` or `https://`.
- **`--host`** *[optional]* – The network interface the MCP server listens on. Default: `127.0.0.1`. Only AI applications on the same computer can connect.
- **`--port`** *[optional]* – The port the MCP server listens on. Default: `3001`.

The MCP server has no credentials of its own. It takes them from each request and passes them on to the FFmate instance, which checks them. An AI application sends either basic auth in the `Authorization` header or an API key in the `X-API-Key` header. An API key also works as a bearer token, for example `Authorization: Bearer ffm_f2paiZBrDmnXE3TOTSNMatx1nvdxglc5DiNGGuWXf7A`.

To call a tool, send a `POST` request to `/mcp`:

```sh
curl -X POST 'http://127.0.0.1:3001/mcp' \
     -H 'Content-Type: application/json' \
     -H 'Accept: application/json, text/event-stream' \
     -H 'X-API-Key: ffm_f2paiZBrDmnXE3TOTSNMatx1nvdxglc5DiNGGuWXf7A' \
     -d '{"jsonrpc": "2.0", "id": 1, "method": "tools/call", "params": {"name": "getVersion", "arguments": {}}}'
```

The MCP server returns the result of the tool as an event:

```plain
event: message
data: {"jsonrpc":"2.0","id":1,"result":{"content":[{"type":"text","text":"{\"version\":\"2.2.0\"}"}]}}
```

::: danger Anyone who can reach the MCP server can use the FFmate instance
The MCP server doesn't check credentials itself. If the FFmate instance runs without `--basic-auth`, everyone who can reach the MCP server can create tasks. Anyone who can create a task, preset or watchfolder can run commands on the computer FFmate runs on. Only set `--host` to another address than `127.0.0.1` when the FFmate instance runs with `--basic-auth`.
:::

## Tools

The MCP server offers one tool for each endpoint in the [Swagger UI](/docs/swagger.md):

| Area | Tools |
| --- | --- |
| [Tasks](/docs/tasks.md) | `createTask`, `getTask`, `listTasks`, `cancelTask`, `restartTask`, `deleteTask` |
| [Batches](/docs/tasks.md#submitting-multiple-tasks-as-a-batch) | `createBatch`, `getBatch` |
| [Presets](/docs/presets.md) | `createPreset`, `getPreset`, `listPresets`, `updatePreset`, `deletePreset` |
| [Watchfolders](/docs/watchfolder.md) | `createWatchfolder`, `getWatchfolder`, `listWatchfolders`, `updateWatchfolder`, `deleteWatchfolder` |
| [Webhooks](/docs/webhooks.md) | `createWebhook`, `getWebhook`, `listWebhooks`, `updateWebhook`, `deleteWebhook`, `listWebhookExecutions` |
| [API keys](/docs/api-keys.md) | `createAPIKey`, `getAPIKey`, `listAPIKeys`, `rotateAPIKey`, `deleteAPIKey` |
| [FFmate instances](/docs/clustering.md) | `listClients` |
| Settings | `getSettings`, `saveSettings` |
| [Debug](/docs/debugging.md#setting-debug-from-the-api) | `setDebugNamespace`, `disableDebug` |
| Version | `getVersion` |

A tool takes the same input as its endpoint. Values from the path and the query string of the endpoint are arguments with the same name, for example `uuid`, `page`, `perPage` and `status`. The request body goes into the `body` argument. A `createTask` call with a `body`:

```json
{
  "name": "createTask",
  "arguments": {
    "body": {
      "name": "Convert interview_cam_a to ProRes",
      "command": "-y -i ${INPUT_FILE} -c:v prores_ks -profile:v 3 ${OUTPUT_FILE}",
      "inputFile": "/volumes/ingest/interview_cam_a.mov",
      "outputFile": "/volumes/export/interview_cam_a_prores.mov"
    }
  }
}
```

The tool returns the JSON that the endpoint returns, here the new task with the status `QUEUED`. A tool whose endpoint returns no body, for example `deleteTask`, returns `success (status 204)`.

::: info Note
- If FFmate rejects a request, the tool returns an error that starts with `ffmate responded with status`, for example `ffmate responded with status 401` when the credentials are missing.
- An API key with `read` access gets `ffmate responded with status 403` from every tool that creates, changes or deletes something.
- The API key tools only work with basic auth.
- If the MCP server can't reach the FFmate instance, the error starts with `failed to reach ffmate`.
:::

## Following Tasks

A task runs after `createTask` has returned. To see how far it is, an assistant calls `getTask` with the task's `uuid`, or `getBatch` for a batch.

AI applications that support the [MCP tasks extension](https://tasks.extensions.modelcontextprotocol.io/specification/2026-07-28/tasks) can follow a task without these calls. For them, `createTask`, `restartTask` and `createBatch` return an MCP task. Its ID is the task's `uuid`, and FFmate asks the AI application to check it every 2 seconds. The status of the MCP task follows the status of the task:

| Task status | MCP task status | Status message |
| --- | --- | --- |
| `QUEUED`, `PRE_PROCESSING`, `POST_PROCESSING` | `working` | The task status, e.g. `QUEUED` |
| `RUNNING` | `working` | The progress, e.g. `RUNNING 42%` |
| `DONE_SUCCESSFUL` | `completed` | `DONE_SUCCESSFUL` |
| `DONE_ERROR` | `completed` | `DONE_ERROR:` and the task's `error` |
| `DONE_CANCELED` | `cancelled` | `DONE_CANCELED` |

A `completed` MCP task holds the finished task as its result. For a task that ended as `DONE_ERROR`, the result is marked as an error.

For a batch, the ID of the MCP task is `batch:` followed by the batch's `uuid`. The MCP task stays `working` until every task in the batch is done, with a status message such as `50%: 1/2 tasks done, 1 running, 0 queued`. Its result is the batch with all its tasks.

Canceling the MCP task cancels the task. For a batch, it cancels every task that isn't done yet.

## Debugging the MCP Server

To log every tool call the MCP server passes on to the FFmate instance, start it with `--debug="*:mcp"`:

```sh
ffmate mcp http --server=http://localhost:3000 --debug="*:mcp"
```

For details, see [Debugging](/docs/debugging.md).
