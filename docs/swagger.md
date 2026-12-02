---
title: "FFmate REST API Reference (Swagger)"
description: "Open the FFmate Swagger UI to see every REST endpoint with its parameters, example requests and responses, and send test requests."
---

# API Documentation with Swagger (OpenAPI)

FFmate comes with a Swagger UI, an interactive reference for its REST API. It lists every endpoint with its parameters, the request body it expects and the responses it returns, including example values. With **Try it out**, a request can be sent to FFmate straight from the page, and the real response is shown below it.

## How to Access the Swagger UI

Once your FFmate server is running, you can access the Swagger UI in your web browser at the following URL:

**`http://<your-ffmate-host>:<port>/swagger/index.html`**

*   Replace `<your-ffmate-host>` with the hostname or IP address where FFmate is running (e.g., `localhost` if running locally).
*   Replace `<port>` with the port number FFmate is listening on (default is `3000`).
*   Opening `/swagger` redirects to the same page.

The Swagger UI is always available, even when FFmate runs with [`--no-ui`](/docs/flags.md#no-ui). With [`--basic-auth`](/docs/flags.md#basic-auth), the page opens without a username and password, but protected API endpoints still need them. **Try it out** sends requests to the host and port the page was opened from.

::: tip Default URL

If you're running FFmate locally on the default port, just copy the URL below into your browser's address bar to access the Swagger (OpenAPI) interface:

```sh
http://localhost:3000/swagger/index.html
```
:::

## What the Swagger UI Covers

The Swagger UI documents every endpoint under `/api/v1`: tasks, batches, presets, watchfolders, webhooks, API keys, clients, settings, debug and version. The [health check, metrics and WebSocket endpoints](/docs/ffmate-internals.md) are not part of it.

The [MCP server](/docs/mcp.md) offers each of these endpoints as a tool for AI assistants and agents.

## Downloading the API Specification

The specification behind the Swagger UI is available as a JSON file in Swagger 2.0 format:

```sh
curl -X GET http://localhost:3000/swagger/doc.json
```

Import it into tools such as Postman or Insomnia, or use it to generate an API client.

## Postman Collection

Prefer testing APIs in Postman?

Click the button below to open the official FFmate Postman collection and start exploring the API with ready-made requests—no setup required.

[<img src="https://run.pstmn.io/button.svg" alt="Run in Postman" style="width: 128px; height: 32px;">](https://www.postman.com/welovemedia/ffmate)