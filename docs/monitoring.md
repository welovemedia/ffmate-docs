---
title: "Monitor FFmate with Prometheus and Grafana"
description: "Set up Prometheus and Grafana for FFmate on your computer or on a free Grafana Cloud account, import the FFmate dashboards and add starter alert rules."
outline: [2, 3]
---

# Monitoring with Grafana

**FFmate's Grafana dashboards** show what your FFmate instances got done and whether anything needs attention: tasks completed, hours of media processed, encoding speed compared to realtime, the queue, and where tasks fail. One FFmate instance or a whole [cluster](/docs/clustering.md) fits on one screen.

The dashboards and alert rules on this page are a starter pack. They're sample configurations to get you started: change the panels, thresholds and alerts, and add your own to fit how you use FFmate.

All you need is Prometheus, which collects the metrics FFmate publishes at [`/metrics`](/docs/ffmate-internals.md#metrics), and Grafana, which shows them. Run both on your own computer or server, or send the metrics to a free Grafana Cloud account.

## The Dashboards

Three dashboards are available on grafana.com. Each one works for one FFmate instance and for a [cluster](/docs/clustering.md).

| Dashboard | What it answers | grafana.com ID |
| --- | --- | --- |
| **FFmate · Overview** | What did FFmate get done, how fast, and is anything waiting or failing? | [`26266`](https://grafana.com/grafana/dashboards/26266-ffmate-overview/) |
| **FFmate · Cluster** | How busy is each FFmate instance, how are the tasks spread, and is the shared queue moving? | [`26267`](https://grafana.com/grafana/dashboards/26267-ffmate-cluster/) |
| **FFmate · Integrations & Health** | Are webhooks, watchfolders, pre- and post-processing scripts and the API working? | [`26268`](https://grafana.com/grafana/dashboards/26268-ffmate-integrations-health/) |

### FFmate · Overview

<ZoomImg src="/img/ffmate-grafana-overview.webp" alt="FFmate Overview dashboard in Grafana with tasks completed, attempt success rate, media processed and speed vs. realtime."/>

### FFmate · Cluster

<ZoomImg src="/img/ffmate-grafana-cluster.webp" alt="FFmate Cluster dashboard in Grafana with three FFmate instances, their slots, running tasks and share of media processed."/>

### FFmate · Integrations & Health

<ZoomImg src="/img/ffmate-grafana-health.webp" alt="FFmate Integrations & Health dashboard in Grafana with webhook deliveries, watchfolder scans and script runs."/>

## Installing Prometheus and Grafana

FFmate uses port `3000`, which is also Grafana's default port. To run both on the same computer, move Grafana to port `3001` as shown for each system below.

### macOS

Install both with [Homebrew](https://brew.sh):

```sh
brew install prometheus grafana
```

Move Grafana to port `3001`:

```sh
sed -i '' 's/^;http_port = 3000/http_port = 3001/' $(brew --prefix)/etc/grafana/grafana.ini
```

Prometheus reads its settings from `$(brew --prefix)/etc/prometheus.yml`. Replace that file's content with the `prometheus.yml` example under [Connecting Prometheus to FFmate](#connecting-prometheus-to-ffmate), which tells Prometheus where FFmate is. Then start both as background services:

```sh
brew services start prometheus
brew services start grafana
```

Prometheus now runs at `http://localhost:9090` and Grafana at `http://localhost:3001`. Homebrew starts them again when you log in. After you change `prometheus.yml`, run `brew services restart prometheus`.

### Windows

Install Grafana with the Windows Package Manager:

```powershell
winget install -e --id GrafanaLabs.Grafana.OSS
```

To move Grafana to port `3001`, copy `conf\sample.ini` to `conf\custom.ini` in Grafana's install folder, for example `C:\Program Files\GrafanaLabs\grafana`. In `custom.ini`, change `;http_port = 3000` to `http_port = 3001`, then restart the Grafana service in **Services**.

Prometheus has no installer for Windows. Download the `windows-amd64` zip from the [Prometheus download page](https://prometheus.io/download/) and unzip it. Replace `prometheus.yml` in that folder with the example under [Connecting Prometheus to FFmate](#connecting-prometheus-to-ffmate), which tells Prometheus where FFmate is. Then start Prometheus from that folder:

```powershell
.\prometheus.exe --config.file=prometheus.yml
```

Prometheus runs as long as the window stays open.

### Linux

On Debian and Ubuntu, install Grafana from Grafana's package repository:

```sh
sudo apt-get install -y apt-transport-https wget gnupg
sudo mkdir -p /etc/apt/keyrings
sudo wget -O /etc/apt/keyrings/grafana.asc https://apt.grafana.com/gpg-full.key
sudo chmod 644 /etc/apt/keyrings/grafana.asc
echo "deb [signed-by=/etc/apt/keyrings/grafana.asc] https://apt.grafana.com stable main" | sudo tee -a /etc/apt/sources.list.d/grafana.list
sudo apt-get update
sudo apt-get install grafana
```

On Fedora, RHEL and Rocky Linux, install Grafana from Grafana's package repository. First, import Grafana's key:

```sh
wget -q -O gpg.key https://rpm.grafana.com/gpg.key
sudo rpm --import gpg.key
```

Then create `/etc/yum.repos.d/grafana.repo` with this content and install Grafana:

```ini
[grafana]
name=grafana
baseurl=https://rpm.grafana.com
repo_gpgcheck=1
enabled=1
gpgcheck=1
gpgkey=https://rpm.grafana.com/gpg.key
sslverify=1
```

```sh
sudo dnf install grafana
```

On every distribution, move Grafana to port `3001`, so it doesn't clash with FFmate on port `3000`, and start it. Grafana then also starts with the system:

```sh
sudo sed -i 's/^;http_port = 3000/http_port = 3001/' /etc/grafana/grafana.ini
sudo systemctl daemon-reload
sudo systemctl enable --now grafana-server
```

For Prometheus, download the `linux-amd64` archive from the [Prometheus download page](https://prometheus.io/download/), or `linux-arm64` on ARM, and unpack it. Replace `prometheus.yml` in the unpacked folder with the example under [Connecting Prometheus to FFmate](#connecting-prometheus-to-ffmate), which tells Prometheus where FFmate is. Then start Prometheus from that folder:

```sh
tar xzf prometheus-<version>.linux-amd64.tar.gz
cd prometheus-<version>.linux-amd64
./prometheus --config.file=prometheus.yml
```

Prometheus now runs at `http://localhost:9090` and Grafana at `http://localhost:3001`.

### Docker

Create a Docker network, so Grafana can reach Prometheus and Prometheus can reach FFmate by their container names:

```sh
docker network create monitoring
```

Put `prometheus.yml` from [Connecting Prometheus to FFmate](#connecting-prometheus-to-ffmate) in a folder named `prometheus`, then start Prometheus and Grafana:

```sh
docker run -d --name prometheus --network monitoring \
     -p 9090:9090 \
     -v "$(pwd)/prometheus:/etc/prometheus" \
     prom/prometheus

docker run -d --name grafana --network monitoring \
     -p 3001:3000 \
     grafana/grafana
```

- `--network monitoring` puts both containers on the network you created.
- `-v "$(pwd)/prometheus:/etc/prometheus"` gives Prometheus your `prometheus.yml`, and the [alert rules](#alerts) once you add them.
- `-p 3001:3000` publishes Grafana on port `3001` of your computer.

If FFmate runs in Docker too, start it with `--network monitoring` and `--name ffmate`, and use `ffmate:3000` as the address in `prometheus.yml`. If FFmate runs directly on your computer, use `host.docker.internal:3000`. On Linux, add `--add-host=host.docker.internal:host-gateway` to the Prometheus `docker run` command, so that this name points to your computer.

After you change `prometheus.yml`, run `docker restart prometheus`.

## Connecting Prometheus to FFmate

Prometheus fetches FFmate's metrics from `/metrics` every 15 seconds. Tell it where FFmate is in `prometheus.yml`. For one FFmate instance on the same computer:

```yaml
global:
  scrape_interval: 15s # how often Prometheus fetches the metrics

scrape_configs:
  - job_name: ffmate # the name the dashboards filter by
    static_configs:
      - targets: ["localhost:3000"] # the FFmate instance, without http:// and /metrics
```

In a [cluster](/docs/clustering.md), list every FFmate instance. Each one counts only the tasks it processed itself, so the dashboards add them up:

```yaml
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: ffmate-cluster
    static_configs:
      - targets: ["render-01:3000", "render-02:3000", "render-03:3000"] # every FFmate instance of the cluster
```

To check the connection, open `http://localhost:9090/targets`. Every FFmate instance should be listed with the state **UP**.

### When FFmate Uses Basic Auth

If FFmate runs with [`--basic-auth`](/docs/flags.md#basic-auth), `/metrics` needs credentials too. Add the username and password below `job_name`:

```yaml
scrape_configs:
  - job_name: ffmate
    basic_auth:
      username: admin # the username from --basic-auth
      password: YOUR_PASSWORD # the password from --basic-auth
    static_configs:
      - targets: ["localhost:3000"]
```

Or give Prometheus its own [API key](/docs/api-keys.md) with `read` access, for example one named `prometheus`, so the FFmate password doesn't have to be in `prometheus.yml`:

```yaml
scrape_configs:
  - job_name: ffmate
    http_headers:
      X-API-Key:
        values: ["YOUR_API_KEY"] # an API key with read access
    static_configs:
      - targets: ["localhost:3000"]
```

After a restart of Prometheus, `http://localhost:9090/targets` lists the FFmate instance with the state **UP**.

## Importing the Dashboards

Open Grafana at `http://localhost:3001` and sign in with the username `admin` and the password `admin`. Grafana asks you to choose a new password.

First, connect Grafana to Prometheus. Go to **Connections** > **Data sources** > **Add data source**, pick **Prometheus**, and enter the Prometheus server URL: `http://localhost:9090`, or `http://prometheus:9090` when both run in Docker. Then click **Save & test**. Grafana confirms with "Successfully queried the Prometheus API."

Then import each dashboard. Go to **Dashboards** > **New** > **Import dashboard**, enter the dashboard's [grafana.com ID](#the-dashboards) and click **Load**, then **Import**.

At the top of each dashboard:

- **Data source** picks the Prometheus data source, if Grafana has more than one.
- **Job** picks a `job_name` from `prometheus.yml`, for example `ffmate` for one FFmate instance or `ffmate-cluster` for a [cluster](/docs/clustering.md).
- **FFmate instance** narrows the Overview and the Integrations & Health dashboard to some of the FFmate instances in the chosen **Job**. Legends show each FFmate instance's [`--identifier`](/docs/flags.md#identifier).

## Using Grafana Cloud for Free

Grafana Cloud runs Grafana and the metrics storage for you, and its [free plan](https://grafana.com/pricing/) needs no credit card. It keeps 14 days of history, allows 3 users and has room for the metrics of a [cluster](/docs/clustering.md) of well over a dozen FFmate instances.

Instead of Prometheus, a small collector called [Grafana Alloy](https://grafana.com/docs/alloy/latest/) runs next to FFmate. It fetches FFmate's metrics and sends them to your Grafana Cloud account.

First, sign up at [grafana.com](https://grafana.com/auth/sign-up/create-user) and create a stack. In the Grafana Cloud portal, open the **Details** of your stack's Prometheus. Note the remote write URL and the username, and create a token with the `metrics:write` scope.

Then install Alloy on the computer that reaches FFmate:

- **macOS**: `brew install grafana/grafana/alloy`. The settings file is `$(brew --prefix)/etc/alloy/config.alloy`.
- **Debian and Ubuntu, Fedora, RHEL and Rocky Linux**: Alloy comes from Grafana's package repository, which you add with the first steps under [Linux](#linux). Then run `sudo apt-get install alloy` or `sudo dnf install alloy`. The settings file is `/etc/alloy/config.alloy`.
- **Windows**: `winget install -e --id GrafanaLabs.Alloy`. The settings file is `config.alloy` in Alloy's install folder, for example `C:\Program Files\GrafanaLabs\Alloy`.
- **Docker**: the `grafana/alloy` image. It runs in the same Docker network as FFmate, here `monitoring`, which you create with `docker network create monitoring`.

Replace the content of `config.alloy` with:

```hcl
prometheus.scrape "ffmate" {
  job_name   = "ffmate" // the name the dashboards filter by
  targets    = [{"__address__" = "localhost:3000"}] // the FFmate instance
  forward_to = [prometheus.remote_write.grafana_cloud.receiver]
}

prometheus.remote_write "grafana_cloud" {
  endpoint {
    url = "YOUR_REMOTE_WRITE_URL" // ends in /api/prom/push

    basic_auth {
      username = "YOUR_USERNAME" // the number from the Prometheus details
      password = "YOUR_TOKEN"    // the token with metrics:write
    }
  }
}
```

For a cluster, list every FFmate instance in `targets`:

```hcl
targets = [
  {"__address__" = "render-01:3000"},
  {"__address__" = "render-02:3000"},
  {"__address__" = "render-03:3000"},
]
```

If FFmate runs with [`--basic-auth`](/docs/flags.md#basic-auth), add the credentials inside `prometheus.scrape "ffmate"`, either the username and password or an [API key](/docs/api-keys.md) with `read` access:

```hcl
basic_auth {
  username = "admin"
  password = "YOUR_PASSWORD"
}
```

```hcl
http_headers = {
  "X-API-Key" = ["YOUR_API_KEY"],
}
```

Start Alloy:

- **macOS**: `brew services start grafana/grafana/alloy`
- **Linux**: `sudo systemctl enable --now alloy`
- **Windows**: restart the **Alloy** service in **Services**.
- **Docker**: put `config.alloy` in the current folder and run `docker run -d --name alloy --network monitoring -v "$(pwd)/config.alloy:/etc/alloy/config.alloy" grafana/alloy run /etc/alloy/config.alloy`

Alloy sends new metrics every minute. In your Grafana Cloud stack, the data source for these metrics already exists, so go straight to [Importing the Dashboards](#importing-the-dashboards) and import them by ID.

## Alerts

The starter alert rules tell you when an FFmate instance stops answering or tasks stop moving:

| Alert | Fires when |
| --- | --- |
| `FFmateInstanceDown` | Prometheus can't reach an FFmate instance for 2 minutes. |
| `FFmateFFmpegMissing` | An FFmate instance can't find FFmpeg. |
| `FFmateHighFailureRate` | More than 10% of task attempts fail over 15 minutes. |
| `FFmateQueueStuck` | A task has been queued for more than 30 minutes. |
| `FFmateQueuedWithFreeSlots` | Tasks wait for more than 5 minutes although FFmate instances have free slots. |
| `FFmateWebhookDeliveriesFailing` | More than 5% of webhook deliveries fail after all retries. |
| `FFmateClusterMessagingErrors` | FFmate instances of a cluster can't share updates with each other. |
| `FFmateWatchfolderScanErrors` | A watchfolder can't be scanned, for example because its folder is missing. |

Save the rules as `ffmate-alerts.yml` next to `prometheus.yml`:

```yaml
# Thresholds are starting points: adjust `for:` and the numbers to your FFmate setup.
# `dashboard` links each alert to an FFmate dashboard: change localhost:3001 to your Grafana address.
groups:
  - name: ffmate
    rules:
      - alert: FFmateInstanceDown
        expr: up{job=~"ffmate.*"} == 0
        for: 2m
        labels: { severity: critical }
        annotations:
          summary: "FFmate instance {{ $labels.instance }} is not reachable"
          description: "Prometheus could not scrape {{ $labels.instance }} for 2 minutes."
          dashboard: "http://localhost:3001/d/ffmate-health"

      - alert: FFmateFFmpegMissing
        expr: ffmate_ffmpeg_available == 0
        for: 1m
        labels: { severity: critical }
        annotations:
          summary: "FFmpeg not found on {{ $labels.instance }}"
          description: "The FFmate instance takes no tasks until FFmpeg is installed or --ffmpeg points to it."
          dashboard: "http://localhost:3001/d/ffmate-health"

      - alert: FFmateHighFailureRate
        expr: |
          sum by (job) (rate(ffmate_tasks_finished_total{result="error"}[15m]))
            / sum by (job) (rate(ffmate_tasks_finished_total{result=~"success|error"}[15m])) > 0.1
          and sum by (job) (increase(ffmate_tasks_finished_total[15m])) > 10
        for: 10m
        labels: { severity: warning }
        annotations:
          summary: "More than 10% of FFmate task attempts fail ({{ $labels.job }})"
          description: "{{ $value | humanizePercentage }} of task attempts failed in the last 15 minutes. A task with retries counts once per attempt."
          dashboard: "http://localhost:3001/d/ffmate-overview"

      - alert: FFmateQueueStuck
        expr: max by (job) (ffmate_cluster_oldest_queued_task_age_seconds) > 1800
        for: 5m
        labels: { severity: warning }
        annotations:
          summary: "A task has been queued for more than 30 minutes ({{ $labels.job }})"
          description: "Check capacity, labels and whether FFmpeg is available on the FFmate instances."
          dashboard: "http://localhost:3001/d/ffmate-overview"

      - alert: FFmateQueuedWithFreeSlots
        expr: |
          max by (job) (ffmate_cluster_tasks{status="QUEUED"}) > 0
          and on (job) (sum by (job) (ffmate_tasks_max_concurrent) - sum by (job) (ffmate_tasks_running)) > 0
          and on (job) max by (job) (ffmate_cluster_oldest_queued_task_age_seconds) > 300
        for: 10m
        labels: { severity: warning }
        annotations:
          summary: "Tasks wait although slots are free ({{ $labels.job }})"
          description: "Usually the tasks' labels don't match any free FFmate instance."
          dashboard: "http://localhost:3001/d/ffmate-cluster"

      - alert: FFmateWebhookDeliveriesFailing
        expr: |
          sum by (job) (rate(ffmate_webhook_deliveries_total{result="failed"}[15m]))
            / sum by (job) (rate(ffmate_webhook_deliveries_total[15m])) > 0.05
        for: 15m
        labels: { severity: warning }
        annotations:
          summary: "More than 5% of webhook deliveries fail after all retries ({{ $labels.job }})"
          dashboard: "http://localhost:3001/d/ffmate-health"

      - alert: FFmateClusterMessagingErrors
        expr: |
          sum by (job) (increase(ffmate_cluster_notification_errors_total[10m])) > 0
          or sum by (job) (increase(ffmate_websocket_broadcasts_dropped_total[10m])) > 0
        for: 5m
        labels: { severity: warning }
        annotations:
          summary: "FFmate cluster updates are failing or being dropped ({{ $labels.job }})"
          description: "The Web UI may show outdated task states. Check the database connection and load."
          dashboard: "http://localhost:3001/d/ffmate-cluster"

      - alert: FFmateWatchfolderScanErrors
        expr: sum by (job, instance) (increase(ffmate_watchfolder_scans_total{result="error"}[15m])) > 0
        for: 15m
        labels: { severity: info }
        annotations:
          summary: "A watchfolder on {{ $labels.instance }} can't be scanned"
          description: "A watched folder is missing or unreadable. The watchfolder shows the error in the Web UI."
          dashboard: "http://localhost:3001/d/ffmate-health"
```

Then load the file in `prometheus.yml`, below `global`:

```yaml
rule_files:
  - ffmate-alerts.yml
```

Restart Prometheus. The rules are listed at `http://localhost:9090/alerts`, and an alert shows **Firing** there while its condition holds. `FFmateInstanceDown` watches every `job_name` in `prometheus.yml` that starts with `ffmate`, for example `ffmate` or `ffmate-cluster`.

To get a message when an alert fires, connect Prometheus to [Alertmanager](https://prometheus.io/docs/alerting/latest/alertmanager/), or create the same rules in [Grafana Alerting](https://grafana.com/docs/grafana/latest/alerting/), which also works on Grafana Cloud.

## Reading the Numbers

- **Counters start at `0` whenever an FFmate instance starts.** The dashboards use Prometheus' `increase()` and `rate()`, which handle the restart, and mark each restart on the time axis.
- **Metrics that start with `ffmate_cluster_` come from the database.** Every FFmate instance that shares the database reports the same value, so combine them with `max`, not `sum`. All other metrics count what one FFmate instance did itself.
- **Failed attempts count every attempt.** A task with `retries: 2` that fails three times counts as three failed attempts. The success rate is calculated per attempt too.
- **Media processed and speed count successful FFmpeg runs.** A task whose command runs FFmpeg twice, for example a two-pass encode, counts the media duration twice.

Every metric FFmate publishes is listed in [FFmate Internals](/docs/ffmate-internals.md#metrics).
