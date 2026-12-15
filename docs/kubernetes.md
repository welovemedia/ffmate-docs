---
title: "Run FFmate on Kubernetes with Helm"
description: "Install FFmate on Kubernetes with the official Helm chart: one FFmate instance on SQLite, or a cluster on PostgreSQL with autoscaling, basic auth, media volumes and Ingress."
---

# Kubernetes

The **official FFmate Helm chart** runs FFmate on any Kubernetes cluster with one command. Out of the box you get one FFmate instance with its database on a persistent volume, so tasks, presets and watchfolders survive pod restarts. Connect the chart to PostgreSQL to run several FFmate instances that share one task queue, and let the autoscaler start more of them when the encodes push up CPU.

The chart takes care of the Kubernetes side: health checks, safe upgrades, basic auth from a Kubernetes secret, media volumes and an Ingress for the Web UI. Every [server flag](/docs/flags.md#server-command-flags) is a setting in the chart's values. Setup takes a few minutes, and the default settings are enough to run your first task.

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

In the install command, `ffmate` names three different things:

- `ffmate`: the name of this install, called a release. Every later `helm` command uses it.
- `ffmate/ffmate`: the chart `ffmate` from the repository `ffmate` you added in the first line.
- `-n ffmate`: the Kubernetes namespace FFmate runs in.

The install starts one FFmate instance from the official [Docker image](/docs/getting-started.md#running-ffmate-with-docker). Your tasks, presets, watchfolders and webhooks are saved on a persistent volume in your cluster, so they're still there after a restart.

By default, FFmate can only be reached from inside your cluster. To open the Web UI on your computer, forward its port:

```bash
kubectl port-forward -n ffmate svc/ffmate 3000:3000
```

Then open `http://127.0.0.1:3000/ui`. The REST API is at `http://127.0.0.1:3000/api/v1`. To reach FFmate without port forwarding, see [Reaching FFmate from Outside the Cluster](#ingress).

To check that FFmate is running, run the chart's test. It starts a short-lived pod that calls FFmate's [health check](/docs/ffmate-internals.md#health-endpoint) and passes when FFmate answers:

```bash
helm test ffmate -n ffmate
```

If FFmate is running correctly, the output includes these lines:

```text
TEST SUITE:     ffmate-test-connection
Phase:          Succeeded
```

::: info Note
Basic auth is off by default, and Helm reminds you of that after every install. Without it, anyone who can reach FFmate can create tasks and run their pre- and post-processing scripts in your pods. Turn on [basic auth](#basic-auth) before FFmate can be reached from outside your cluster, for example through an [Ingress](#ingress), a load balancer or a node port.
:::

## Configuring FFmate

FFmate's [server flags](/docs/flags.md#server-command-flags) are set in the chart's values, under `ffmate`. Put the ones you want to change in a values file such as `ffmate-values.yaml`. For example, to set [`--max-concurrent-tasks`](/docs/flags.md#max-concurrent-tasks) to 5 and turn on [`--debug`](/docs/flags.md#debug) messages for tasks, add these values to the file:

```yaml
ffmate:
  maxConcurrentTasks: 5
  debug: "info:?,warn:?,error:?,*:task"
```

Then pass the file to Helm with `-f`:

```bash
helm upgrade ffmate ffmate/ffmate -n ffmate -f ffmate-values.yaml
```

To keep FFmate on one version, add `--version` to `helm install` and `helm upgrade`, for example `--version 0.1.0`. To update FFmate later, run `helm repo update`, then `helm upgrade` with the new version.

When you run `helm upgrade` on an FFmate instance that uses SQLite, FFmate is unavailable for a few seconds during the upgrade. Kubernetes stops the old pod before it starts the new one, because only one pod can use the SQLite database at a time.

::: warning Uninstalling deletes the database
`helm uninstall` also deletes the persistent volume claim the chart created, and with it the SQLite database. To keep the data, create the volume claim yourself and set `persistence.existingClaim` to its name, or use [PostgreSQL](#running-a-cluster).
:::

## Basic Auth

FFmate supports [basic auth](/docs/flags.md#basic-auth), and we recommend turning it on. To do that, store the username and password in a Kubernetes secret and give the chart the secret's name. The chart hands both to FFmate when the pod starts, so the password never ends up in your values file.

Create the secret in the namespace FFmate runs in. If FFmate isn't installed yet, create the namespace first with `kubectl create namespace ffmate`. This example sets the username `admin` and the password `change-me`:

```bash
kubectl create secret generic ffmate-basic-auth -n ffmate \
  --type=kubernetes.io/basic-auth \
  --from-literal=username=admin \
  --from-literal=password='change-me'
```

Then add the secret's name to your values file:

```yaml
ffmate:
  basicAuth:
    existingSecret: ffmate-basic-auth
```

Pass the values file to `helm install` when you install FFmate, or to `helm upgrade` if FFmate is already running. With basic auth on, the Web UI and the REST API ask for this username and password. The [health endpoint](/docs/ffmate-internals.md#health-endpoint) `/health` stays open, so the Kubernetes health checks and `helm test` keep working.

In case you already keep a username and password in a secret of your own, for example one created by a secrets manager, you can use it instead of creating a new one. Add the secret's name to the values file, along with the keys that hold the username and password:

```yaml
ffmate:
  basicAuth:
    existingSecret: my-existing-secret  # the name of your secret
    userKey: user                       # the key that holds the username
    passwordKey: pass                   # the key that holds the password
```

## Media Files

Out of the box, FFmate can't see your media files. A task can only read and write files inside the pod, and those are gone when the pod restarts. To give FFmate access to your files, connect your storage with two settings in your values file.

First, describe your storage with `extraVolumes`. Give it a name of your choice, and say where the files are and how to reach them. This example connects the folder `/volume1/videos`, which the NAS at `192.168.1.20` shares over NFS, and names it `videos`:

```yaml
extraVolumes:
  - name: videos              # a name of your choice
    nfs:                      # the protocol the NAS uses to share it
      server: 192.168.1.20    # the address of the NAS
      path: /volume1/videos   # the shared folder on the NAS
```

Then choose the folder FFmate sees the files in with `extraVolumeMounts`, using the same name:

```yaml
extraVolumeMounts:
  - name: videos              # the same name as in extraVolumes
    mountPath: /media         # the folder FFmate sees the files in
```

FFmate now sees the files from `/volume1/videos` on the NAS in `/media`. Tasks and [watchfolders](/docs/watchfolder.md) use these paths. For example, the file `/volume1/videos/incoming/clip.mov` on the NAS is `"inputFile": "/media/incoming/clip.mov"` in a task.

The chart accepts any kind of Kubernetes volume, not only NFS, for example a persistent volume claim or a folder on the node. To FFmate, each one is just a folder.

## Running a Cluster

One FFmate instance runs a limited number of tasks at once. To run more, start several FFmate instances that share one task queue. On Kubernetes, each pod is one FFmate instance, and each one picks up queued tasks on its own. [Clustering](/docs/clustering.md) explains how FFmate instances share tasks and watchfolders.

All FFmate instances in a cluster share one PostgreSQL database. The chart doesn't install PostgreSQL for you, so create a database for FFmate first, as described in [Setting up PostgreSQL](/docs/clustering.md#setting-up-postgresql).

FFmate connects to the database with a [PostgreSQL URL](/docs/flags.md#database) that includes the password. Like the basic auth password, the chart reads it from a Kubernetes secret. Create the secret with the URL under the key `uri`. If the password contains special characters, write them URL-encoded, for example `@` as `%40`:

```bash
kubectl create secret generic ffmate-postgres -n ffmate \
  --from-literal=uri='postgresql://ffmate:secret@postgres:5432/ffmate?sslmode=disable'
```

Then add the secret's name and the number of FFmate instances to your values file, and pass it to `helm install` or `helm upgrade`:

```yaml
externalDatabase:
  existingSecret: ffmate-postgres   # the secret with the PostgreSQL URL

replicaCount: 3                     # how many FFmate instances to run
```

`externalDatabase.existingSecret` must be set whenever `replicaCount` is above `1` or autoscaling is on. Otherwise, `helm install` stops with this error:

```text
Error: INSTALLATION FAILED: execution error at (ffmate/templates/deployment.yaml:1:4): replicaCount > 1 and autoscaling require externalDatabase.existingSecret (SQLite supports a single instance)
```

With PostgreSQL, `helm upgrade` doesn't stop all pods at once. Kubernetes starts a new pod, waits until it's ready, and only then stops an old one, until every pod runs the new version. The Web UI and the REST API stay available the whole time. A task that is running on a pod when it's replaced ends with an error. If the task has [retries](/docs/tasks.md#task-properties) left, it goes back to the queue and another FFmate instance runs it.

If PostgreSQL isn't reachable yet when a pod starts, FFmate stops and Kubernetes keeps restarting it until the database is up.

FFmate reads the PostgreSQL URL only when its pod starts. If you change the URL in the secret later, restart the pods to pick it up:

```bash
kubectl rollout restart -n ffmate deployment/ffmate
```

In a cluster, every FFmate instance needs a unique [identifier](/docs/flags.md#identifier). The chart takes care of this and uses each pod's name, for example `ffmate-6d9c7b5f4-x2k8p`.

Any FFmate instance in the cluster can pick up any task, so all pods need the same [media files](#media-files) in the same folder, for example `/media`. An NFS share works well for this, because every pod can use it at the same time.

::: info Note
The Web UI connects to one of the pods through the Kubernetes service. It shows every task in the cluster, but its live logs only come from that one pod.
:::

### Labels

With [labels](/docs/flags.md#labels), you decide which FFmate instances run which tasks. For example, tasks that encode with a graphics card should only run on pods whose machine has one. The chart sets the labels with `ffmate.labels`, and every pod of an install gets the same ones.

To run FFmate instances with different labels, install the chart a second time under another release name. Both installs use the same PostgreSQL database, so they share one task queue. This example adds an install called `ffmate-gpu` next to the existing `ffmate`. Its pods get the label `gpu` and only run on the Kubernetes nodes with a graphics card:

```yaml
# gpu-values.yaml
externalDatabase:
  existingSecret: ffmate-postgres   # the same secret as the first install

ffmate:
  labels: [gpu]                     # the FFmate label of these pods

nodeSelector:
  gpu: "true"                       # only nodes you labelled gpu=true in Kubernetes
```

```bash
helm install ffmate-gpu ffmate/ffmate -n ffmate -f gpu-values.yaml
```

A task labelled `gpu` now only runs on the pods of `ffmate-gpu`. Tasks without labels run on any pod of either install.

### Autoscaling

With autoscaling, Kubernetes adds FFmate instances when there's a lot to encode and removes them again when it's quiet. It decides by CPU use: when the running pods are busy, it adds pods, and each new pod starts on queued tasks a few seconds after it's ready. For example, 16 queued encodes that would take about 30 minutes on one pod finished in about 9 minutes after Kubernetes had added 3 more pods.

Autoscaling needs the [Kubernetes metrics server](https://github.com/kubernetes-sigs/metrics-server), which reports how much CPU each pod uses. If `kubectl top pods -n ffmate` shows CPU values, your cluster already has it.

To turn on autoscaling, add these values instead of `replicaCount`:

```yaml
autoscaling:
  enabled: true
  minReplicas: 1                       # the fewest FFmate instances
  maxReplicas: 4                       # the most FFmate instances
  targetCPUUtilizationPercentage: 80   # add pods above 80% of the CPU request

resources:
  requests:
    cpu: "2"                           # the CPU each pod asks for: 2 cores
```

Kubernetes measures CPU use against `resources.requests.cpu`, the CPU each pod asks for, so autoscaling needs this value.

[Labels](#labels) work with autoscaling too. Each install has its own autoscaler, so `ffmate-gpu` adds pods when its tasks keep it busy, while `ffmate` stays as it is.

#### How Fast It Scales

How quickly Kubernetes adds pods depends on the CPU request, and on whether the pods have a CPU limit, the most CPU a pod may use:

* **Request and limit set to the same value**, for example 2 cores for both: a pod can never use more than its request, so Kubernetes adds about one pod every 30 seconds.
* **A small request and no limit**, for example `cpu: 250m`, a quarter of a core: FFmpeg uses many times the request, so Kubernetes goes straight to `maxReplicas`.

The first new pod arrives 30 to 60 seconds after the encodes start. Once they're done, Kubernetes waits about 5 minutes before it removes pods.

#### What the Autoscaler Doesn't See

Kubernetes only looks at CPU use. It doesn't see FFmate's task queue, and that has two effects:

* **A full queue alone doesn't add pods.** Kubernetes adds pods only when the running pods are busy. Tasks that need little CPU, such as copying streams with `-c copy`, can wait in the queue without any pod being added.
* **Removing pods can stop running tasks.** Kubernetes doesn't know which pods are running tasks.

When Kubernetes removes a pod, its FFmate instance stops at once. About 60 seconds later, the tasks it was running end as `DONE_ERROR` with the error `client disconnected during execution`. Tasks with [`retries`](/docs/tasks.md#task-properties) left go back to the queue and start again from the beginning on another pod. [When an FFmate Instance Fails](/docs/clustering.md#when-an-ffmate-instance-fails) explains this in more detail.

::: tip
With autoscaling, set `retries` on your tasks or presets, for example `"retries": 2`, so tasks stopped by a removed pod run again. If your tasks run for hours, use a fixed `replicaCount` instead.
:::

[Watchfolders](/docs/watchfolder.md) keep working while Kubernetes adds and removes pods.

## Reaching FFmate from Outside the Cluster {#ingress}

By default, FFmate is only reachable inside your cluster. To open the Web UI and the REST API from outside, turn on the chart's Ingress. An Ingress passes web traffic from outside the cluster on to FFmate, either under a host name such as `ffmate.example.com` or under an IP address. It needs an Ingress controller in your cluster, for example [Traefik](https://doc.traefik.io/traefik/).

With an Ingress, anyone who knows the address can open FFmate. Turn on [basic auth](#basic-auth) before you turn on the Ingress, so the Web UI and the REST API ask for a username and password.

The example below makes FFmate available at `https://ffmate.example.com`. It uses Traefik as the Ingress controller and [cert-manager](https://cert-manager.io/) for the HTTPS certificate. cert-manager is a separate tool that requests the certificate, for example from [Let's Encrypt](https://letsencrypt.org/), and renews it before it expires. The example expects cert-manager to be installed in your cluster with an issuer named `letsencrypt`:

```yaml
ingress:
  enabled: true
  className: traefik                              # the Ingress controller to use
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt   # the cert-manager issuer for the certificate
  hosts:
    - host: ffmate.example.com                    # the host name for FFmate
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: ffmate-tls                      # the secret the certificate is stored in
      hosts:
        - ffmate.example.com
```

Pass the values file to `helm install` or `helm upgrade`, and the Web UI opens at `https://ffmate.example.com/ui`. Some Ingress controllers need extra settings for the Web UI's live updates, but Traefik works without them.

To reach FFmate by IP address instead, leave the host empty. With a host name set, Traefik only passes on requests for that host name, and a request to the IP address doesn't reach FFmate:

```yaml
ingress:
  enabled: true
  className: traefik
  hosts:
    - host: ""                                    # no host name, so the IP address works
      paths:
        - path: /
          pathType: Prefix
```

Pass the values file to `helm install` or `helm upgrade`. Traefik now passes on every request it receives to FFmate, so the Web UI opens at Traefik's IP address, for example `http://203.0.113.10/ui`. To find that address, run `kubectl get service -A` and look for the Traefik service. Its address is in the `EXTERNAL-IP` column. This setup has no certificate, so it uses plain HTTP.

If your cluster has no Ingress controller, you can make FFmate reachable by IP address through its Kubernetes service instead. Set `service.type` in your values file:

```yaml
service:
  type: LoadBalancer    # or NodePort
```

* `LoadBalancer` gives FFmate its own IP address, and the Web UI opens at that address on port `3000`, for example `http://203.0.113.20:3000/ui`. The address comes from the load balancer of your cluster. Without a load balancer, the address stays `<pending>`.
* `NodePort` opens a port between `30000` and `32767` on every node of your cluster, and the Web UI opens at the IP address of any node on that port.

After `helm install` or `helm upgrade`, Helm prints the commands that show the address of the Web UI.

## Settings Reference

The chart has two kinds of settings: FFmate settings, which the chart turns into FFmate's [server flags](/docs/flags.md#server-command-flags), and Kubernetes settings, which describe how the pods run. Put the ones you want to change in your values file, as described in [Configuring FFmate](#configuring-ffmate).

### FFmate Settings

Every pod of an install starts with the same FFmate settings.

| Setting | Default | What it does |
| --- | --- | --- |
| `ffmate.port` | `3000` | The port FFmate listens on inside the pod. Sets [`--port`](/docs/flags.md#port). |
| `ffmate.maxConcurrentTasks` | `3` | How many tasks each pod runs at the same time. Sets [`--max-concurrent-tasks`](/docs/flags.md#max-concurrent-tasks). |
| `ffmate.debug` | `info:?,warn:?,error:?` | Which messages FFmate writes to the pod's log. Sets [`--debug`](/docs/flags.md#debug). |
| `ffmate.sendTelemetry` | `true` | Whether FFmate sends anonymous usage data. Sets [`--send-telemetry`](/docs/flags.md#send-telemetry). |
| `ffmate.identifier` | the pod name | The unique name of each FFmate instance. Sets [`--identifier`](/docs/flags.md#identifier). |
| `ffmate.labels` | none | Labels that route tasks to the pods of this install, for example `[gpu, eu]`. See [Labels](#labels). Sets [`--labels`](/docs/flags.md#labels). |
| `ffmate.ffmpeg` | `/usr/local/bin/ffmpeg` | Where FFmpeg is in the FFmate image. Sets [`--ffmpeg`](/docs/flags.md#ffmpeg). |
| `ffmate.basicAuth.existingSecret` | none | The secret with the username and password. See [Basic Auth](#basic-auth). |
| `ffmate.basicAuth.userKey`, `ffmate.basicAuth.passwordKey` | `username`, `password` | The keys in that secret that hold the username and password. |
| `ffmate.extraArgs` | none | Server flags that have no setting in the chart. |
| `externalDatabase.existingSecret` | none | The secret with the PostgreSQL URL. Without it, FFmate uses SQLite. See [Running a Cluster](#running-a-cluster). |
| `externalDatabase.uriKey` | `uri` | The key in that secret that holds the PostgreSQL URL. |

The chart sets two more server flags itself, so they have no setting. `--host=0.0.0.0` lets the Kubernetes service and the health checks reach FFmate. `--no-ui` only stops FFmate from trying to open a browser inside the pod, and the Web UI works as usual.

### Kubernetes Settings

| Setting | Default | What it does |
| --- | --- | --- |
| `image.repository` | `ghcr.io/welovemedia/ffmate` | The FFmate image. |
| `image.tag` | the FFmate version that comes with the chart | The version of the FFmate image. |
| `replicaCount` | `1` | How many FFmate instances to run. Above `1` needs PostgreSQL. |
| `autoscaling.enabled` | `false` | Turns on the autoscaler. See [Autoscaling](#autoscaling). |
| `autoscaling.minReplicas`, `autoscaling.maxReplicas` | `1`, `5` | The minimum and maximum number of FFmate instances the autoscaler runs. |
| `autoscaling.targetCPUUtilizationPercentage` | `80` | The CPU use, as a percentage of the pods' CPU request, that the autoscaler aims for. |
| `persistence.enabled` | `true` | Keeps the SQLite database on a persistent volume. With `false`, the database is lost when the pod restarts. |
| `persistence.size` | `1Gi` | The size of the SQLite volume. |
| `persistence.storageClass` | the cluster default | The storage class of the SQLite volume. |
| `persistence.existingClaim` | none | A persistent volume claim of your own for the SQLite database. |
| `extraVolumes`, `extraVolumeMounts` | none | Extra storage for the pods, for example the folder with your media files. See [Media Files](#media-files). |
| `extraEnv` | none | Extra environment variables for the pods. |
| `service.type`, `service.port` | `ClusterIP`, `3000` | How FFmate is reachable. See [Reaching FFmate from Outside the Cluster](#ingress). |
| `ingress.*` | off | The Ingress. See [Reaching FFmate from Outside the Cluster](#ingress). |
| `resources`, `nodeSelector`, `tolerations`, `affinity` | none | Standard Kubernetes pod settings. |
| `podSecurityContext`, `securityContext` | none | Standard Kubernetes security settings. |

To see every setting with its default, run:

```bash
helm show values ffmate/ffmate
```
