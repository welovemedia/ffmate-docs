---
title: "Run FFmate on Kubernetes with Helm"
description: "Install FFmate on Kubernetes with the official Helm chart: one FFmate instance on SQLite, or a cluster on PostgreSQL with autoscaling, basic auth, media volumes and Ingress."
---

# Kubernetes

The **official FFmate Helm chart** runs FFmate on any Kubernetes cluster with one command. Start with a single FFmate instance that keeps its database on a persistent volume, then point the chart at PostgreSQL and scale to as many FFmate instances as your encodes need, by hand or with the autoscaler.

The chart takes care of the Kubernetes side: health checks, safe upgrades, basic auth from a Kubernetes secret, media volumes and an Ingress for the Web UI. Every [server flag](/docs/flags.md#server-command-flags) is a setting in the chart's values. Setup takes a few minutes: add the chart repository, install, and open the Web UI.

## Requirements

- A Kubernetes cluster and `kubectl` connected to it.
- [Helm](https://helm.sh/docs/intro/install/).
- For a [cluster of FFmate instances](#running-a-cluster): a PostgreSQL database that the pods can reach.

## Installing FFmate

Add the chart repository and install FFmate into its own namespace:

```bash
helm repo add ffmate https://welovemedia.github.io/ffmate-helm
helm repo update
helm install ffmate ffmate/ffmate -n ffmate --create-namespace
```

This starts one FFmate instance with the [Docker image](/docs/getting-started.md#running-ffmate-with-docker) that matches the chart. Its SQLite database lives on a 1 GiB persistent volume, so tasks, presets, watchfolders and webhooks survive restarts.

FFmate is only reachable inside the Kubernetes cluster. To open the Web UI from your computer, forward the port:

```bash
kubectl port-forward -n ffmate svc/ffmate 3000:3000
```

Then open `http://127.0.0.1:3000/ui`. The REST API is at `http://127.0.0.1:3000/api/v1`. To reach FFmate without port forwarding, see [Ingress](#ingress).

Check that FFmate answers inside the cluster:

```bash
helm test ffmate -n ffmate
```

::: info Note
After the install, Helm prints a warning while basic auth is off. Set up [basic auth](#basic-auth) before anyone else can reach FFmate.
:::

## Changing Settings

Put your settings in a values file, for example `my-values.yaml`, and pass it with `-f`:

```yaml
ffmate:
  maxConcurrentTasks: 5
  debug: "info:?,warn:?,error:?,*:task"
```

```bash
helm upgrade ffmate ffmate/ffmate -n ffmate -f my-values.yaml
```

Pin the chart version with `--version`, for example `--version 0.1.0`, so an install never changes without you noticing. To update FFmate, run `helm repo update` and the same `helm upgrade` command.

With SQLite, the old pod stops before the new one starts, because only one pod can use the database volume. So FFmate is unavailable for a few seconds during every upgrade.

::: warning Uninstalling deletes the database
`helm uninstall` also deletes the persistent volume claim the chart created, and with it the SQLite database. To keep the data, create the volume claim yourself and set `persistence.existingClaim` to its name, or use [PostgreSQL](#running-a-cluster).
:::

## Basic Auth

Without basic auth, anyone who can reach FFmate can create tasks with [pre- and post-processing scripts](/docs/pre-post-processing.md), and those scripts can run any command inside the pod. Turn on [`--basic-auth`](/docs/flags.md#basic-auth) with a Kubernetes secret:

```bash
kubectl create secret generic ffmate-basic-auth -n ffmate \
  --type=kubernetes.io/basic-auth \
  --from-literal=username=admin \
  --from-literal=password='change-me'
```

```yaml
ffmate:
  basicAuth:
    existingSecret: ffmate-basic-auth
```

The Web UI and API now ask for the username and password. `/health` stays open, so the Kubernetes health checks and `helm test` keep working. If your secret uses other key names, set `ffmate.basicAuth.userKey` and `ffmate.basicAuth.passwordKey`.

## Media Files

FFmate needs access to the files it transcodes and the folders it writes to. Mount your storage with `extraVolumes` and `extraVolumeMounts`. For example, an NFS share mounted at `/media`:

```yaml
extraVolumes:
  - name: media
    nfs:
      server: nas.local
      path: /export/media

extraVolumeMounts:
  - name: media
    mountPath: /media
```

Tasks and [watchfolders](/docs/watchfolder.md) then use paths below `/media`, for example `"inputFile": "/media/incoming/clip.mov"`.

## Running a Cluster

With PostgreSQL, the chart runs several FFmate instances that share one task queue. Each pod is one FFmate instance and picks up queued tasks on its own. See [Clustering](/docs/clustering.md) for how FFmate instances share tasks and watchfolders.

The chart doesn't install PostgreSQL. Create a database for FFmate first, as described in [Setting up PostgreSQL](/docs/clustering.md#setting-up-postgresql). FFmate creates its tables on the first start.

1. Store the database address in a secret under the key `uri`. Special characters in the password must be URL-encoded, for example `@` as `%40`:

    ```bash
    kubectl create secret generic ffmate-postgres -n ffmate \
      --from-literal=uri='postgresql://ffmate:secret@postgres:5432/ffmate?sslmode=disable'
    ```

2. Point the chart at the secret and choose how many FFmate instances to run:

    ```yaml
    externalDatabase:
      existingSecret: ffmate-postgres

    replicaCount: 3
    ```

3. Install or upgrade with these values.

The chart refuses `replicaCount` above `1` and autoscaling without `externalDatabase.existingSecret`, because SQLite only works with one FFmate instance.

With PostgreSQL, upgrades replace the pods one at a time, so FFmate stays available. If PostgreSQL isn't reachable yet, FFmate stops and Kubernetes starts it again until the database answers. FFmate reads the secret when the pod starts, so restart the pods after you change it:

```bash
kubectl rollout restart -n ffmate deployment/ffmate
```

Each pod's name is its FFmate instance's [identifier](/docs/flags.md#identifier), for example `ffmate-6d9c7b5f4-x2k8p`, so every FFmate instance in the cluster has its own name. Leave `ffmate.identifier` empty when you run more than one pod.

Every pod needs the same files at the same paths, so a task can run on any of them. Use storage that several pods can mount at once, such as an NFS share, for your [media files](#media-files).

::: info Note
The Web UI connects to one pod through the Kubernetes service. It shows every task in the cluster, but the live log stream only shows the logs of that pod.
:::

### Labels

[`--labels`](/docs/flags.md#labels) controls which tasks and watchfolders an FFmate instance processes. In the chart, `ffmate.labels` gives the same labels to every pod of the release:

```yaml
ffmate:
  labels: [gpu]
```

To run FFmate instances with different labels, install the chart a second time under another release name, with the same database and different labels. For example, `ffmate` for general tasks and `ffmate-gpu` on the nodes with graphics cards:

```bash
helm install ffmate-gpu ffmate/ffmate -n ffmate -f gpu-values.yaml
```

```yaml
# gpu-values.yaml
externalDatabase:
  existingSecret: ffmate-postgres

ffmate:
  labels: [gpu]

nodeSelector:
  gpu: "true"
```

Tasks labelled `gpu` then only run on the pods of `ffmate-gpu`.

### Autoscaling

Instead of a fixed `replicaCount`, Kubernetes can add and remove FFmate instances based on CPU use. When many tasks are queued, the FFmate instances that are running get busy, Kubernetes adds pods, and each new pod starts on queued tasks a few seconds after it's ready. In a test with 16 queued encodes, 4 pods finished in about 9 minutes what one pod would have needed about 30 minutes for.

```yaml
autoscaling:
  enabled: true
  minReplicas: 1
  maxReplicas: 4
  targetCPUUtilizationPercentage: 80

resources:
  requests:
    cpu: "2"
```

The autoscaler needs `resources.requests.cpu` and the [Kubernetes metrics server](https://github.com/kubernetes-sigs/metrics-server). [Labels](#labels) work too: each release has its own autoscaler, so a busy `ffmate-gpu` release adds pods while `ffmate` stays as it is.

#### How Fast It Scales

Kubernetes compares the CPU the pods use with `resources.requests.cpu`. So the request decides how quickly pods are added:

* **Request and limit set to the same value**, for example `cpu: "2"` for both: a pod can't use more than its request, so Kubernetes adds about one pod every 30 seconds. In the test, it went from 1 to 4 pods in about 2 minutes.
* **A small request and no limit**, for example `cpu: 250m`: FFmpeg uses many times the request, so Kubernetes goes straight to `maxReplicas`. In the test, it went from 1 to 4 pods in about 30 seconds.

The first new pod arrives 30 to 60 seconds after the load starts. When the work is done, Kubernetes waits about 5 minutes before it removes pods.

#### What the Autoscaler Doesn't See

Kubernetes only sees CPU use, not the FFmate queue:

* **Queued tasks don't add pods on their own.** Kubernetes adds pods only when the running FFmate instances are busy. Tasks that need little CPU, such as copying streams with `-c copy`, can wait in the queue while no pod is added.
* **Scaling down can stop running tasks.** Kubernetes doesn't know which pods are running tasks when it removes pods. In a test with light tasks on 4 pods, it removed the 3 pods that were running tasks and kept the idle one.

When a pod is removed, its FFmate instance stops at once. About 60 seconds later, its running tasks end as `DONE_ERROR` with the error `client disconnected during execution`. Tasks with [`retries`](/docs/tasks.md#task-properties) left go back into the queue and start from the beginning on another pod. See [When an FFmate Instance Fails](/docs/clustering.md#when-an-ffmate-instance-fails).

::: tip
With autoscaling, give your tasks and presets `retries`, for example `"retries": 2`, so tasks stopped by a scale-down run again. If your tasks run for hours, a fixed `replicaCount` is the safer choice.
:::

[Watchfolders](/docs/watchfolder.md) keep working while pods come and go. In a test, 24 files dropped into a watchfolder during scaling gave exactly 24 tasks, spread across all pods.

Removed pods stay on the Web UI's [Clients](/docs/web-ui.md#clients) page, shown as offline.

## Ingress

To reach the Web UI and API at a host name, turn on the Ingress. For example, with the NGINX Ingress Controller and a TLS certificate from cert-manager:

```yaml
ingress:
  enabled: true
  className: nginx
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt
  hosts:
    - host: ffmate.example.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: ffmate-tls
      hosts:
        - ffmate.example.com
```

The Web UI is then at `https://ffmate.example.com/ui`. It gets live updates over a WebSocket connection at `/api/v1/ws`, which the NGINX Ingress Controller allows without extra settings.

To use a load balancer or node port instead, set `service.type` to `LoadBalancer` or `NodePort`. After `helm install`, Helm prints the address of the Web UI.

## Settings Reference

The FFmate settings below set the [server flags](/docs/flags.md#server-command-flags) of every pod. The chart always starts FFmate with `--host=0.0.0.0`, so the Kubernetes service and health checks can reach it, and with `--no-ui`, which only stops FFmate from opening a browser. The Web UI is still served.

| Setting | Default | What it does |
| --- | --- | --- |
| `ffmate.port` | `3000` | Port FFmate listens on inside the pod. Sets [`--port`](/docs/flags.md#port). |
| `ffmate.maxConcurrentTasks` | `3` | Tasks each pod runs at the same time. Sets [`--max-concurrent-tasks`](/docs/flags.md#max-concurrent-tasks). |
| `ffmate.debug` | `info:?,warn:?,error:?` | Log output. Sets [`--debug`](/docs/flags.md#debug). |
| `ffmate.sendTelemetry` | `true` | Sets [`--send-telemetry`](/docs/flags.md#send-telemetry). |
| `ffmate.identifier` | the pod name | Sets [`--identifier`](/docs/flags.md#identifier). |
| `ffmate.labels` | none | List of labels, for example `[gpu, eu]`. Sets [`--labels`](/docs/flags.md#labels). |
| `ffmate.ffmpeg` | `/usr/local/bin/ffmpeg` | FFmpeg in the image. Sets [`--ffmpeg`](/docs/flags.md#ffmpeg). |
| `ffmate.basicAuth.existingSecret` | none | Secret with the username and password. See [Basic Auth](#basic-auth). |
| `ffmate.extraArgs` | none | Any other server flag, for example `["--some-flag=value"]`. |
| `externalDatabase.existingSecret` | none | Secret with the PostgreSQL address. Without it, FFmate uses SQLite. See [Running a Cluster](#running-a-cluster). |
| `externalDatabase.uriKey` | `uri` | Key in that secret. |

The Kubernetes settings:

| Setting | Default | What it does |
| --- | --- | --- |
| `image.repository` | `ghcr.io/welovemedia/ffmate` | FFmate image. |
| `image.tag` | the FFmate version of the chart | Image tag. |
| `replicaCount` | `1` | Number of FFmate instances. Above `1` needs PostgreSQL. |
| `autoscaling.enabled` | `false` | Turns on the autoscaler. See [Autoscaling](#autoscaling). |
| `persistence.enabled` | `true` | Keeps the SQLite database on a persistent volume. With `false`, it's lost when the pod restarts. |
| `persistence.size` | `1Gi` | Size of the SQLite volume. |
| `persistence.storageClass` | the cluster default | Storage class of the SQLite volume. |
| `persistence.existingClaim` | none | Use your own volume claim for SQLite. |
| `extraVolumes`, `extraVolumeMounts` | none | Media storage. See [Media Files](#media-files). |
| `extraEnv` | none | Extra environment variables. |
| `service.type`, `service.port` | `ClusterIP`, `3000` | How FFmate is reachable in the cluster. |
| `ingress.*` | off | See [Ingress](#ingress). |
| `resources`, `nodeSelector`, `tolerations`, `affinity` | none | Standard Kubernetes pod settings. |
| `podSecurityContext`, `securityContext` | none | Standard Kubernetes security settings. |

To see every setting with its default, run:

```bash
helm show values ffmate/ffmate
```
