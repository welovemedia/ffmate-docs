---
title: "What Is FFmate? FFmpeg Automation Server"
description: "FFmate is an open-source server that queues and runs FFmpeg tasks through a REST API, with presets and watchfolders."
---

# What Is FFmate?

**FFmate is a modern and powerful automation layer built on top of [FFmpeg](https://ffmpeg.org/)—designed to make video and audio transcoding simpler, smarter, and easier to integrate, for people and AI agents alike.**


While `FFmpeg` is the industry standard for media encoding and conversion, it can be complex to use directly—especially at scale.  

With FFmate, you get all the raw power of `FFmpeg`—plus the tools you need to automate, monitor, and scale your workflows with ease.

Whether you’re a developer building a media pipeline, a workflow engineer needing to run transcoding at scale, or a non-technical user who wants simple batch conversions, FFmate brings all the tools for you and your AI agents to use `FFmpeg` in the simplest and most powerful way.

## Key Features

- **REST API** – Create and control tasks, presets, watchfolders and webhooks from any external app or script. See [Swagger](/docs/swagger.md).
- **Queueing System** – Submit as many tasks as needed. They wait in a queue and run by priority. See [Tasks](/docs/tasks.md).
- **MCP Server** – Enables AI agents to control FFmate end-to-end, making it fully agentic. See [MCP Server](/docs/mcp.md).
- **Cluster Support** – Run multiple FFmate instances together on different machines, even in different locations. See [Clustering](/docs/clustering.md).
- **Labels** – In a cluster, choose which FFmate instances pick up which tasks, for example only the ones with a GPU. See [`--labels`](/docs/flags.md#labels).
- **Automatic Retries** – Set how many times a failed task is retried. See [Task Properties](/docs/tasks.md#task-properties).
- **Wildcards** – Insert file names, dates, metadata and more into commands, file paths and scripts. See [Wildcards](/docs/wildcards.md).
- **Webhook Notifications** – Send real-time updates to external endpoints whenever a task, batch, preset or watchfolder changes, so external workflows can react to what happens in FFmate.
- **Watchfolder** – Automatically detect and process new files as they appear.
- **Pre & Post Processing Actions** – Execute custom commands or scripts before and after transcoding.
- **Preconfigured Presets** – FFmate comes with 20 ready-to-use presets for the most common workflows.
- **Web UI** – Follow tasks live, manage presets, watchfolders and webhooks, see every FFmate instance and read the logs, all in the browser. See [Web UI](/docs/web-ui.md#dashboard).
- **Monitoring** – Check whether each FFmate instance is up and ready with the health endpoint, and track core metrics with Prometheus. See [FFmate Internals](/docs/ffmate-internals.md).
- **API Keys** – Give each app, script or AI agent that needs to interact with FFmate its own `read` or `write` access API key.
- **Runs as a Service** – Install FFmate once, and it runs in the background and starts with the computer. See [Service Command](/docs/flags.md#service-command).
- **Runs Everywhere** – Windows, macOS, Linux, Docker and Kubernetes. See [Getting Started](/docs/getting-started.md).

Want to see it in action? Skip to the [Getting started](/docs/getting-started.md)

## Use Cases

### Automated Media Transcoding

Easily automate common media processing tasks like video conversion, audio extraction, and thumbnail generation.  
FFmate allows you to submit multiple `FFmpeg` jobs at once and handles them efficiently through a built-in queueing system.  
Perfect for post-production pipelines, cloud workflows, or any scenario where repetitive transcoding needs to be streamlined.


### Workflow & Pipeline Automation

[Webhooks](/docs/webhooks.md) tell other systems when a task, batch, preset or watchfolder changes, for example a media asset management system, an internal automation tool or a publishing service in the cloud.

No polling required—just configure your target endpoints and go.

### Running FFmpeg Tasks at Scale

Run FFmate as a centralized, API-first backend for all your `FFmpeg` tasks.  
Set how many tasks each FFmate instance runs at the same time, based on the machine's resources. When one machine isn't enough, create a [cluster](/docs/clustering.md) and have multiple FFmate instances work on the same queue.  
With full control over job priority, queuing, and task lifecycle, FFmate is ideal for high-volume transcoding environments where reliability and automation matter.

Use it to power:

- Cloud-based encoding workflows.  
- Media conversion microservices.
- Internal development tools that need `FFmpeg` processing on demand.


### Drop Folder Ingest

Set up a watchfolder to automatically detect new files and trigger predefined processing workflows—perfect for camera card offloads, shared storage, or ingest pipelines.

## Who's Behind FFmate

FFmate is created and maintained by developers and product managers at [MoovIT GmbH](https://moovit.de), a German systems integrator and software company that brings video production and IT together.

MoovIT sponsors FFmate by letting the team build and maintain it during their working hours, alongside MoovIT's own projects. This support is what makes FFmate possible and keeps it free and open source under the [AGPL-3.0 license](https://opensource.org/license/agpl-v3).
