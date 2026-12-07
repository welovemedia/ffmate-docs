---
title: "FFmate REST API Reference (Swagger)"
description: "Open the FFmate Swagger UI to see every REST endpoint with its parameters, example requests and responses, and send test requests."
---

# API Documentation with Swagger (OpenAPI)

FFmate comes with a **Swagger UI** that documents every endpoint of its REST API. For each endpoint, it lists its parameters, the request body it expects and the responses it returns, with example values. With **Try it out**, you can send a real request to FFmate from the page and see the response right below.

## How to Access the Swagger UI

Once your FFmate server is running, you can access the Swagger UI in your web browser at the following URL:

`http://<your-ffmate-host>:<port>/swagger/index.html`

*   Replace `<your-ffmate-host>` with the hostname or IP address of the machine FFmate runs on, for example `localhost` when it runs on your computer.
*   Replace `<port>` with the port FFmate listens on. The default is `3000`.
*   Opening `/swagger` takes you to the same page.

The Swagger UI is always available, even when FFmate runs with [`--no-ui`](/docs/flags.md#no-ui). With [`--basic-auth`](/docs/flags.md#basic-auth), the Swagger UI opens without basic auth, but requests to protected endpoints still need basic auth credentials or an [API key](/docs/api-keys.md). **Try it out** sends requests to the host and port the page was opened from.

::: tip Default URL

If you're running FFmate locally on the default port, just copy this URL into your browser's address bar:

```sh
http://localhost:3000/swagger/index.html
```
:::

## What the Swagger UI Covers

The Swagger UI documents every endpoint under `/api/v1`: tasks, batches, presets, watchfolders, webhooks, API keys, clients, settings, debug and version. The [health check, metrics and WebSocket endpoints](/docs/ffmate-internals.md) are not part of it.

## Downloading the API Specification

The specification behind the Swagger UI is available as a JSON file in Swagger 2.0 format:

```sh
curl -X GET http://localhost:3000/swagger/doc.json
```

Import it into applications such as [Postman](https://www.postman.com/) or [Insomnia](https://insomnia.rest/), or generate an API client from it.

## Postman Collection

Prefer testing APIs in Postman?

Click the button below to open the official FFmate Postman collection and start exploring the API with ready-made requests—no setup required.

[<img src="https://run.pstmn.io/button.svg" alt="Open the FFmate collection in Postman." style="width: 128px; height: 32px;">](https://www.postman.com/welovemedia/ffmate)