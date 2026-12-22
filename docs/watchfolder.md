---
title: "FFmate Watchfolders: Automatic Processing"
description: "A watchfolder scans a folder and creates an FFmate task for each new file once it stops growing, with filters and lock files."
---

# Watchfolders

**Watchfolders** in FFmate allow you to automatically detect and process new files in a specified directory.

Once a watchfolder is configured, FFmate will **continuously scan** the folder for new files and create **tasks** to process them based on a task preset. 

The watchfolder feature is useful for **automatically transcoding** footage from a camera SD card dropped into a network share or creating low-resolution versions of high-resolution files exported from an NLE for review.

## How Watchfolders Work

1. **Monitor a Folder** – FFmate scans the specified directory and all its subfolders at a **set interval** to watch for new files. Hidden files, whose names start with `.`, are skipped.  
2. **Detect New Files** – When a new file appears, FFmate doesn’t process it immediately. Instead, it checks the file’s **size** over time.  
   - If the size continues to change, the file is still being copied or written.  
   - If the size remains the same for a number of consecutive checks (controlled by the `growthChecks` setting), FFmate considers the file as finished and creates a task for it. With `growthChecks` set to `0` or `1`, FFmate creates the task at the first scan.  

    By waiting until the file stops growing, FFmate ensures that partially copied or incomplete files aren’t processed too early. This is especially important for large media files being uploaded over a network or transferred from external systems.

3. **Create Tasks** – Each finished file results in a **new [task](/docs/tasks.md)** that FFmate processes automatically.

    Before FFmate creates the task, it writes an empty `.lock` file next to the file (e.g., `movie.mp4` → `movie.mp4.lock`).
    
    This special file ensures the file isn’t picked up again, even after a restart. If the `.lock` file is removed while the original is still in the folder, the watchfolder will see it as new and process it again.

    FFmate therefore needs write access to the folder. Without it, FFmate creates no tasks, and the watchfolder's `error` says `the watchfolder must be writable`.

    If FFmate can't create the task, for example because the preset no longer exists, it removes the `.lock` file and tries again at a later scan.

### Watchfolder metadata

Tasks created by a watchfolder always include a specific `metadata` object populated with file information about the item that triggered the task. This includes:  

- `path` — the absolute path to the watchfolder  
- `relativeDir` — the relative directory of the file inside the watchfolder  
- `relativePath` — the relative path to the file inside the watchfolder  
- `uuid` — the unique identifier of the watchfolder that generated the task

Example:  

```json
"metadata": {
  "ffmate": {
    "watchfolder": {
      "path": "/volumes/ffmate/wf",
      "relativeDir": "parent/subfolder1",
      "relativePath": "parent/subfolder1/18moo.mov",
      "uuid": "06bbbe21-8003-41b3-94f4-62508486c482"
    }
  }
}
```
  
### Watchfolder Task Flow

The diagram below shows how a file dropped into a watchfolder becomes a [task](/docs/tasks.md) in FFmate.

```mermaid
flowchart LR

    %% Styles
    classDef monitor fill:#99d6ff,stroke:#2060a0,stroke-width:1.2px,color:#000;
    classDef detect  fill:#ffff99,stroke:#2060a0,stroke-width:1.2px,color:#000;
    classDef create  fill:#99ff99,stroke:#2d7a2d,stroke-width:1.2px,color:#000;
    classDef lock    fill:#ffcc99,stroke:#a65c00,stroke-width:1.2px,color:#000;

    %% Nodes
A["Monitor Folder<br>Scan directory at set interval<br>&nbsp;"]:::monitor
B["Detect New Files<br>Wait until file copy completes<br>&nbsp;"]:::detect
C["Mark File as Picked Up<br>FFmate processes each file only once<br>&nbsp;"]:::lock
D["Create Tasks<br>Create FFmate task for each file<br>&nbsp;"]:::create

    %% Flow
    A --> B --> C --> D
```

## Creating a Watchfolder  

To create a watchfolder, send a `POST` request to the FFmate API:

```sh
curl -X POST http://localhost:3000/api/v1/watchfolders \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Camera Card Watch",
       "description": "Automatically processes camera footage",
       "interval": 10,
       "growthChecks": 3,
       "preset": "cabfad2c-70d1-4df6-9267-f549a376301f",
       "path": "/volumes/media/camera_cards",
       "suspended": false,
       "filter": {
         "extensions": {
           "exclude": ["tmp", "log"]
         }
       }
     }'
```

Replace the value of `preset` with the `uuid` of your preset and `path` with a folder on your machine.

FFmate returns the new watchfolder with its `uuid`:

```json
{
  "uuid": "a6e22ce9-8744-4701-940a-11b98f034d0b",
  "name": "Camera Card Watch",
  "description": "Automatically processes camera footage",
  "path": "/volumes/media/camera_cards",
  "preset": "cabfad2c-70d1-4df6-9267-f549a376301f",
  "interval": 10,
  "growthChecks": 3,
  "suspended": false,
  "filter": { "extensions": { "exclude": ["tmp", "log"], "include": null } },
  "lastCheck": 0,
  "createdAt": 1796639473615,
  "updatedAt": 1796639473615
}
```

A `watchfolder.created` event is also fired via [webhooks](/docs/webhooks#watchfolder-events)

💡 Tip: Creating a new watchfolder? You can define and save watchfolders directly in the [FFmate Web UI](/docs/web-ui.md) without writing any API requests

## Watchfolder Properties

- **`name`** *[mandatory, string]* – A name for the watchfolder.  
- **`description`** *[optional, string]* – A description of what this watchfolder does.  
- **`interval`** *[mandatory, integer]* – How many seconds FFmate waits between scans of the folder. Minimum: `1`.  
- **`growthChecks`** *[mandatory, integer]* – The number of consecutive scans a file must keep the same size before FFmate creates a task. In a [cluster](/docs/clustering.md#watchfolders-in-a-cluster), each FFmate instance counts its own scans. Minimum: `0`.  
- **`preset`** *[mandatory, string]* – The `uuid` of the [preset](/docs/presets.md) FFmate uses for every task this watchfolder creates.  
- **`path`** *[mandatory, string]* – The **absolute path** of the directory to monitor.  
- **`suspended`** *[optional, boolean]* – Pauses watchfolder scanning. When set to `true`, FFmate temporarily stops detecting and processing files in the folder. Default: `false`.
- **`labels`** *[optional, array of strings]* – Up to 5 labels, each 1 to 32 characters long. Only an FFmate instance with at least one matching label scans the watchfolder. A watchfolder without labels is scanned by any FFmate instance. Labels can use `*` as a wildcard, for example `gpu-*`. The tasks it creates don't inherit these labels; they get the labels of the preset. See [`--labels`](/docs/flags.md#labels).
- **`filter`** *[optional, object]* – Selects by file extension the files FFmate creates tasks for. For example, to create tasks only for `.mov` and `.mp4` files and to skip `.tmp` files:

  ```json
  { "filter": { "extensions": { "include": ["mov", "mp4"], "exclude": ["tmp"] } } }
  ```

  An extension can be written with or without the dot, for example `mp4` or `.mp4`. It only matches after a dot, so `mov` doesn't match a file named `clipmov`. Default: no filter, so no file is skipped because of its extension.
  - **`extensions.exclude`** *[optional, array of strings]* – FFmate checks this first and skips every file with one of these extensions, for example `tmp` and `log`.
  - **`extensions.include`** *[optional, array of strings]* – For the files that are left, FFmate creates tasks only for these extensions, for example `mov` and `mp4`. Without `include`, FFmate creates a task for every file that isn't excluded.

  An extension in both `exclude` and `include` is skipped, because `exclude` is checked first.

FFmate adds these properties to every watchfolder it returns:

- **`uuid`** – The unique ID of the watchfolder.
- **`createdAt`** / **`updatedAt`** – When the watchfolder was created and last changed, in milliseconds since the Unix epoch.
- **`lastCheck`** – When FFmate last scanned the folder, in milliseconds since the Unix epoch.
- **`error`** – Why the last scan failed, for example because the folder doesn't exist or FFmate can't write to it. The next successful scan clears it.

## Listing Watchfolders  

Send a `GET` request to the FFmate API to list all configured watchfolders.

```sh
curl -X GET 'http://localhost:3000/api/v1/watchfolders?page=0&perPage=10'
```

FFmate returns a JSON array containing all configured watchfolders, each with the same fields as the response above. The `X-Total` response header provides the total number of watchfolders.

**Query Parameters:**

- **`page`** *[optional, integer]* – Specifies which page of results to retrieve. Default: `0`.
- **`perPage`** *[optional, integer]* – Defines how many watchfolders should be included in each page. Default: `100`. Maximum: `100`.

💡 Tip: Need an overview of all watchfolders? You can browse and manage them easily in the [FFmate Web UI](/docs/web-ui.md).

## Getting a Single Watchfolder

To retrieve the details of a specific watchfolder, send a `GET` request to the FFmate API, including the watchfolder's `uuid` in the path.

```sh
curl -X GET http://localhost:3000/api/v1/watchfolders/{uuid}
```

FFmate responds with a JSON object containing the full details of the specified watchfolder.

💡 Tip: Want a quick way to check the watchfolder details? You can view watchfolder configurations directly in the [FFmate Web UI](/docs/web-ui.md) without using the API.

## Updating a Watchfolder

You can update an existing watchfolder's configuration by sending a `PUT` request to the FFmate API, including the watchfolder's `uuid` in the path. The request body should contain the complete, updated definition of the watchfolder. You can find a list of all available properties in the [Watchfolder Properties](#watchfolder-properties) section above.

```sh
curl -X PUT http://localhost:3000/api/v1/watchfolders/{uuid} \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Camera Card Watch",
       "description": "Processes high-res camera footage",
       "interval": 15,
       "growthChecks": 5,
       "preset": "cabfad2c-70d1-4df6-9267-f549a376301f",
       "path": "/volumes/media/camera_cards_archive",
       "suspended": false,
       "filter": {
         "extensions": {
           "include": ["mov", "mp4", "mxf"]
         }
       }
     }'
```

FFmate responds with the full JSON object representing the updated watchfolder. FFmate uses the new configuration from the next scan on. A new `interval` applies after the wait that is already running, without a restart. A `watchfolder.updated` event is also fired via [webhooks](/docs/webhooks#watchfolder-events)

💡 Tip: Making changes to a watchfolder? You can update settings like filters and intervals directly in the [FFmate Web UI](/docs/web-ui.md).

## Suspending a Watchfolder

The `suspended` flag lets you temporarily stop FFmate from detecting and processing files in a watchfolder. This is especially useful in production environments when you need to pause file processing during ingest operations, workflow changes, system maintenance. It also enables external applications or schedulers to programmatically start or stop a watchfolder as needed.

To suspend a watchfolder, send a `PUT` request to the FFmate API with the watchfolder’s `uuid` in the path and the `suspended` flag set to `true`.  
For example:

```sh
curl -X PUT http://localhost:3000/api/v1/watchfolders/{uuid} \
     -H "Content-Type: application/json" \
     -d '{
       "name": "Camera Card Watch",
       "description": "Processes high-res camera footage",
       "interval": 15,
       "growthChecks": 5,
       "preset": "cabfad2c-70d1-4df6-9267-f549a376301f",
       "path": "/volumes/media/camera_cards_archive",
       "suspended": true,
       "filter": {
         "extensions": {
           "include": ["mov", "mp4", "mxf"]
         }
       }
     }'
```

FFmate responds with the full JSON object representing the updated watchfolder. When `suspended` is set to `true`, FFmate temporarily halts scanning and file processing in that folder. 

To resume scanning, send another `PUT` request with `suspended` set to `false`. Updating the `suspended` state counts as a watchfolder update, so it will also trigger a `watchfolder.updated` via [webhooks](/docs/webhooks#watchfolder-events).

💡 Tip: You can also suspend and resume watchfolder scanning directly in the [FFmate Web UI](/docs/web-ui.md).

## Deleting a Watchfolder 

Send a `DELETE` request to the FFmate API to remove a watchfolder by including the watchfolder's `uuid` in the path.

```sh
curl -X DELETE http://localhost:3000/api/v1/watchfolders/{uuid}
```

FFmate responds with a `204` No Content status. The watchfolder will be **removed** from the system, and any monitoring for that folder will **stop**. The files in the folder and their `.lock` files stay where they are. A `watchfolder.deleted` event is also fired via [webhooks](/docs/webhooks#watchfolder-events)

💡 Tip: No need to send a delete request manually—you can remove watchfolders instantly from the [FFmate Web UI](/docs/web-ui.md).