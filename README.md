# K3s Homelab

**k3s-server** · [Case study](#case-study) · [Architecture](#architecture) · [Repositories ↗](https://github.com/ryanyychen-home)

Infrastructure case study / Yu You Chen

# K3s App Platform

A personal K3s homelab, from a Hyper-V VM to an Ubuntu VPS on OVH Cloud. I built a shared home for my apps with GitOps deployments, hostname routing, persistent data, and monitoring.

**[Read the case study ↓](#case-study)** · [View platform source ↗](https://github.com/ryanyychen-home/k3s-server)

Built and operated by Yu You Chen (Ryan Chen) · Ongoing

> built at home / shared on the web
>
> Small footprint. Room to experiment.
>
> **[k3s-server ↗](https://github.com/ryanyychen-home/k3s-server)**<br />
> Personal apps · hands-on learning<br />
> Homelab

| Topology | Ingress | Delivery |
| --- | --- | --- |
| [Single node](#component-k3s) | [Traefik](#component-traefik) | [Argo CD](#component-argocd) |

[Explore the server ↓](#architecture)

---

<a id="case-study"></a>

01 / Context & decisions

## A shared platform for personal apps.

Running an app means managing its deployment, traffic, data, and failures. This project brings those responsibilities together for applications including Mahjong Tracker, RangeLab, and Card Wallet.

Configuration ownership

### Bootstrap once. Reconcile from Git.

Terraform installs Argo CD and the `apps` and `cluster` root Applications into an existing K3s cluster. Argo CD then manages ongoing configuration, including its own chart upgrades. Terraform ignores later changes to the bootstrap release so the tools do not compete.

VM provisioning, K3s installation and upgrades, and host setup remain separate operational tasks.

[Terraform scope ↗](https://github.com/ryanyychen-home/k3s-server/blob/main/terraform/README.md)

Application boundaries

### Keep workloads with their code.

Each app repository owns its Deployment, Service, Ingress, storage configuration, and image reference. The platform repository registers apps and manages shared components through separate GitOps roots.

Argo CD’s automated sync, pruning, and self-healing reconcile that desired state. Required secrets are installed separately from Git.

[Repository layout & app registration ↗](https://github.com/ryanyychen-home/k3s-server/blob/main/README.md)

Public traffic

### One entry path. Routes per app.

Cloudflare terminates HTTPS and sends traffic through an outbound tunnel to Traefik’s internal ClusterIP Service. Each app’s Ingress matches its hostname and routes to a Kubernetes Service.

The wildcard route for `*.uuchen.dev` means a new app normally needs an Ingress rather than another tunnel. Argo CD and monitoring interfaces require Cloudflare Access.

[Traffic & access configuration ↗](https://github.com/ryanyychen-home/k3s-server/blob/main/README.md#traffic-and-access)

---

<a id="architecture"></a>

02 / Architecture

## How the K3s platform fits together.

K3s is a lightweight version of Kubernetes (k8s), the platform that runs these apps. Mine runs on an Ubuntu VPS on OVH Cloud, after starting life in a Hyper-V virtual machine on my Windows PC. It’s a place to build useful tools and learn how to run them, from the first deployment to everyday updates.

### The system, connected

Explore the branches. Open a component. See how it connects.

The live page has one branching map with shared nodes. Selecting a component highlights every direct incoming and outgoing connection and opens its explanation.

**Filter diagram:** Select one or more categories to show their components and connections. Combine filters to see how they work together. Hosting, Deployment, Web traffic, and Monitoring can be selected independently; shared nodes appear whenever a selected connection uses them. The map rearranges for the selected categories. Click blank space in the diagram to close an explanation without changing the filters.

The live diagram has a compact laptop layout so its filters, complete chart, and selected explanation can be viewed together. Smaller windows retain a horizontally scrollable map. Filter transitions take at most about 0.4 seconds and are disabled when reduced motion is requested.

```mermaid
flowchart LR
  ovh["OVH Cloud"]
  ubuntu["Ubuntu Server"]
  k3s["K3s"]
  apps["Applications"]
  landing["Landing page"]
  mahjong["Mahjong Tracker"]
  poker["RangeLab"]
  wallet["Credit Wallet"]
  git["Git repositories"]
  actions["GitHub Actions"]
  ghcr["GHCR"]
  argocd["Argo CD"]
  terraform["Terraform"]
  visitors["Your browser"]
  cloudflare["Cloudflare Tunnel"]
  traefik["Traefik"]
  prometheus["Prometheus"]
  grafana["Grafana"]
  ovh -->|"Hosts Ubuntu"| ubuntu
  ubuntu -->|"Runs K3s"| k3s
  k3s -->|"Schedules workloads"| apps
  k3s -->|"Runs the ingress controller"| traefik
  apps -->|"Runs the landing page"| landing
  apps -->|"Runs Mahjong Tracker"| mahjong
  apps -->|"Runs the poker practice app"| poker
  apps -->|"Runs the private card tracker and public preview"| wallet
  git -.->|"Triggers builds"| actions
  actions -.->|"Publishes container images"| ghcr
  ghcr -.->|"Supplies referenced container images"| k3s
  actions -.->|"Commits updated image references"| git
  git -.->|"Supplies desired manifests"| argocd
  terraform -.->|"Bootstraps Argo CD"| argocd
  argocd -.->|"Reconciles cluster configuration"| k3s
  visitors -->|"Sends HTTPS requests"| cloudflare
  cloudflare -->|"Tunnels requests to the internal ingress"| traefik
  traefik -->|"Routes requests through Kubernetes Services"| apps
  k3s -->|"Runs the metrics collector"| prometheus
  k3s -->|"Runs monitoring dashboards"| grafana
  k3s -->|"Cluster metrics"| prometheus
  mahjong -->|"Application metrics (/metrics)"| prometheus
  prometheus -->|"Query results for dashboards"| grafana
  traefik -->|"Ingress metrics"| prometheus
  cloudflare -->|"Tunnel metrics"| prometheus
```

Hosting, deployment, web traffic, and monitoring use distinct saturated colors in the live diagram: blue solid, purple dashed, orange dash-dot, and teal dotted. The filter legend repeats those colors and patterns in both themes. Crossings are separate connections; components are the junctions. Monitoring arrows show returned metrics and query results. Prometheus initiates scrapes; Grafana initiates queries.

GitHub Actions commits image references back to Git. Argo CD applies those manifests before K3s starts the new image. The apex uuchen.dev is hosted separately.

### Component explanations

<details>
<summary><strong>OVH Cloud</strong> · Virtual server</summary>


The machine behind the cluster.

**In this setup**

An OVH Cloud VPS provides the compute and disk for the production server. It replaced the original Windows and Hyper-V host; the same GitOps approach now runs on a cloud VM.

**How it connects**

Hosts Ubuntu Server, which runs the single K3s node.

[Explore the source ↗](https://github.com/ryanyychen-home/k3s-server)

</details>

<details>
<summary><strong>Ubuntu Server</strong> · Operating system</summary>


A Linux home for the platform.

**In this setup**

Ubuntu is the operating system on the VPS. K3s runs as a system service here, while the applications run in containers inside Kubernetes. Host setup and Kubernetes configuration are separate responsibilities.

**How it connects**

Runs on the OVH VPS and supplies the operating-system environment for K3s.

[Explore the source ↗](https://github.com/ryanyychen-home/k3s-server)

</details>

<details>
<summary><strong>K3s</strong> · Kubernetes runtime</summary>

<a id="component-k3s"></a>


One node. The control plane and the workloads.

**In this setup**

K3s packages Kubernetes (k8s) into a lightweight distribution. This cluster uses a single node for both control-plane and worker responsibilities: it manages the desired workloads, starts containers, and provides Services and storage for the apps.

**How it connects**

Runs on Ubuntu, receives configuration through Argo CD, pulls application images from GHCR, and runs the workloads behind Traefik.

[Explore the source ↗](https://github.com/ryanyychen-home/k3s-server)

</details>

<details>
<summary><strong>Applications</strong> · Hosted workloads</summary>


The useful things at the end of the stack.

**In this setup**

Mahjong Tracker, RangeLab, Credit Wallet, and this landing page run as Kubernetes workloads. Each app repository owns its deployment manifests, Service, and Ingress. Mahjong and Credit Wallet also use persistent storage for their SQLite databases and daily backup snapshots.

**How it connects**

K3s runs the containers. Traefik sends requests to each app through its Kubernetes Service.

[Explore the source ↗](https://github.com/ryanyychen-home)

</details>

<details>
<summary><strong>Git repositories</strong> · Desired state</summary>


Configuration that can be reviewed and repeated.

**In this setup**

The k3s-server repository separates platform components from application registrations. App repositories own their own manifests. Publishing workflows commit new image references back to Git; Argo CD watches those repositories and reconciles the declared state.

**How it connects**

Provides the manifests Argo CD applies. GitHub Actions updates image references after publishing an application image.

[Explore the source ↗](https://github.com/ryanyychen-home)

</details>

<details>
<summary><strong>GitHub Actions</strong> · Build and release</summary>


Turn a code change into a deployable image.

**In this setup**

Repository workflows build and publish container images to GitHub Container Registry. They then record a versioned image reference in the app manifests. The landing page workflow also checks the packaged server’s cache headers before updating its deployment.

**How it connects**

Publishes to GHCR and writes the image reference back to Git. Argo CD handles the subsequent cluster reconciliation.

[Explore the source ↗](https://github.com/ryanyychen-home/k3s-server-landing)

</details>

<details>
<summary><strong>GHCR</strong> · Container registry</summary>


A home for the built application images.

**In this setup**

GitHub Container Registry stores the container images produced by the publishing workflows. Deployments refer to a specific version or digest rather than relying on an image that changes under the same reference.

**How it connects**

Receives images from GitHub Actions. K3s pulls the referenced images when the workload configuration changes.

[Explore the source ↗](https://github.com/ryanyychen-home)

</details>

<details>
<summary><strong>Argo CD</strong> · GitOps reconciler</summary>

<a id="component-argocd"></a>


Keep the cluster aligned with Git.

**In this setup**

Terraform bootstraps Argo CD and its GitOps roots. Argo CD then manages the platform components and app registrations from Git, applying desired changes and correcting drift. K3s owns the bundled Traefik installation; Argo CD manages its configuration.

**How it connects**

Reads platform and app manifests from Git and applies them to K3s. Its administrative interface is protected with Cloudflare Access.

[Explore the source ↗](https://github.com/ryanyychen-home/k3s-server)

</details>

<details>
<summary><strong>Terraform</strong> · Platform bootstrap</summary>


Establish the starting point.

**In this setup**

Terraform installs Argo CD and its GitOps roots inside an existing K3s cluster. VM provisioning, K3s installation and upgrades, and host configuration remain separate operational tasks.

**How it connects**

Installs the initial Argo CD release and GitOps roots; Argo CD becomes the ongoing reconciler for Git-managed configuration.

[Explore the source ↗](https://github.com/ryanyychen-home/k3s-server/tree/main/terraform)

</details>

<details>
<summary><strong>Your browser</strong> · Public internet</summary>


A hostname is the front door.

**In this setup**

Visitors open an app hostname such as mahjong.uuchen.dev, poker.uuchen.dev, cards.uuchen.dev, or landing.uuchen.dev over HTTPS. The personal website at uuchen.dev is hosted separately and is not served by this cluster.

**How it connects**

Connects to Cloudflare over HTTPS. The requested hostname is preserved so Traefik can choose the right app.

[Traffic & access configuration ↗](https://github.com/ryanyychen-home/k3s-server#traffic-and-access)

</details>

<details>
<summary><strong>Cloudflare Tunnel</strong> · Public entry point</summary>


Publish the apps without public web ports on the VPS.

**In this setup**

Cloudflare terminates public HTTPS. The cloudflared connector runs inside the cluster and establishes an outbound tunnel. The wildcard route for *.uuchen.dev forwards app traffic through that tunnel to the internal Traefik Service.

**How it connects**

Receives HTTPS requests from visitors and forwards them to Traefik. Administrative access is protected separately.

[Explore the source ↗](https://github.com/ryanyychen-home/k3s-server)

</details>

<details>
<summary><strong>Traefik</strong> · Ingress routing</summary>

<a id="component-traefik"></a>


The hostname decides where a request goes.

**In this setup**

Traefik is the ingress controller bundled with K3s. It runs behind an internal ClusterIP Service. Each app defines an Ingress hostname; Traefik matches the incoming request and forwards it to the app’s Kubernetes Service.

**How it connects**

Receives requests from Cloudflare Tunnel, then routes them through Services to application pods. Unmatched hostnames do not have an application route.

[Explore the source ↗](https://github.com/ryanyychen-home/k3s-server)

</details>

<details>
<summary><strong>Landing page</strong> · Project case study</summary>

The map of the projects and the platform.

**In this setup**

This static site is packaged in an nginx container and deployed to K3s. It introduces the server, links to the hosted apps, and explains the architecture.

**How it connects**

A workload in K3s, reached through Cloudflare Tunnel, Traefik, and its Kubernetes Service.

[Open the repository ↗](https://github.com/ryanyychen-home/k3s-server-landing)

</details>

<details>
<summary><strong>Mahjong Tracker</strong> · Game night companion</summary>

Record the games. Compare the results. Settle up.

**In this setup**

Mahjong Tracker records session results, rankings, trends, and settlements. Its SQLite database and backup snapshots use persistent Kubernetes storage.

**How it connects**

A separate workload in K3s with its own Service and Ingress hostname, reached through the same Cloudflare and Traefik entry path.

[Open the repository ↗](https://github.com/ryanyychen-home/mahjong-tracker)

</details>

<details>
<summary><strong>RangeLab</strong> · Poker GTO practice</summary>

Practice GTO decisions. Learn by playing.

**In this setup**

Study solved heads-up spots with precomputed action frequencies and expected-value differences, or practice full hands against simulated opponents. RangeLab is for learning GTO strategy in different situations and playing for fun.

**How it connects**

Runs as a static site in K3s at poker.uuchen.dev. Decisions and hand simulation run in the browser; solved study data is generated offline on my PC, so the VPS serves the app and data without running a poker solver.

[Open app ↗](https://poker.uuchen.dev) · [Open the repository ↗](https://github.com/ryanyychen-home/poker-gto-trainer)

</details>

<details>
<summary><strong>Credit Wallet</strong> · Private card tracker</summary>

Organize cards. Review statements. Understand spending.

**In this setup**

Credit Wallet tracks credit cards, benefits, statement transactions, and spending. PDF imports can be reviewed and edited before saving. Accounts are created by the administrator; the public, read-only preview uses fictional data.

**How it connects**

A Django app served by Gunicorn and WhiteNoise in K3s at cards.uuchen.dev, behind Cloudflare Tunnel and Traefik. Each signed-in user has a separate wallet. SQLite records and daily backup snapshots use persistent Kubernetes storage.

[Preview app ↗](https://cards.uuchen.dev/preview/) · [Open the repository ↗](https://github.com/ryanyychen-home/card-wallet)

</details>

<details>
<summary><strong>Prometheus</strong> · Metrics collection</summary>

Collect the measurements. Retain the history.

**In this setup**

Prometheus scrapes server, container, Kubernetes state, Traefik, Cloudflare connector, and Mahjong metrics every 60 seconds. node-exporter and kube-state-metrics supply host and object data. A dedicated persistent volume retains seven days or 4 GB of metric blocks, whichever comes first.

**How it connects**

Runs in K3s and supplies Grafana’s data source. Mahjong exposes a separate internal metrics endpoint. The Prometheus query UI requires Cloudflare Access.

[Protected query UI ↗](https://prometheus.uuchen.dev) · [Configuration ↗](https://github.com/ryanyychen-home/k3s-server/blob/main/cluster/prometheus.yaml)

</details>

<details>
<summary><strong>Grafana</strong> · Monitoring dashboards</summary>

Understand the server and the apps at a glance.

**In this setup**

Grafana queries the internal Prometheus data source. Its VM Overview dashboard shows CPU, memory, disk, and network activity; a separate Mahjong Tracker dashboard shows application health, API traffic, latency, database errors, and backup freshness. Both dashboards refresh once per minute.

**How it connects**

Argo CD provisions Grafana and its dashboards. Browser access is protected by Cloudflare Access; these dashboards are not public.

[Protected VM dashboard ↗](https://grafana.uuchen.dev/d/vm-overview) · [Mahjong dashboard ↗](https://grafana.uuchen.dev/d/mahjong-app) · [Configuration ↗](https://github.com/ryanyychen-home/k3s-server/blob/main/cluster/grafana.yaml)

</details>

### Design principles

1. **Declarative by default**<br />
   Desired state lives in version-controlled configuration.
2. **Small and understandable**<br />
   Every component earns its place in the stack.
3. **Made to be used**<br />
   Personal projects get a home on the public web.
4. **Built to evolve**<br />
   The same workflow can grow with new applications and nodes.

---

<a id="delivery"></a>

03 / Delivery

## GitOps deployments with Argo CD.

This site follows the same GitOps model it describes. Its publishing workflow records the new image in Git; Argo CD reconciles that manifest. Publishing an image alone does not update the workload.

| 1 · Build & record | 2 · Reconcile | 3 · Serve |
| --- | --- | --- |
| A code push triggers GitHub Actions to build and publish an nginx image to GHCR, then commit the Git SHA image tag into the deployment manifest. | Argo CD detects drift and applies the declared manifests. | K3s schedules the workload and Traefik routes the request. |

[Explore the server configuration on GitHub ↗](https://github.com/ryanyychen-home/k3s-server)

---

<a id="migration"></a>

04 / Migration & recovery

## Move the platform. Preserve the data.

The move from Windows Hyper-V to OVH Cloud on December 10, 2026 required a controlled cutover for Mahjong Tracker’s SQLite database, alongside the Kubernetes configuration.

- **Stop the writer.** The desktop app was stopped before taking the final SQLite backup.
- **Restore and verify.** The VPS database passed its integrity check, and every table’s row count matched the source.
- **Verify the new backup path.** Backup history was copied and a fresh backup Job completed successfully on the VPS.

### Retirement is part of recovery.

The old cluster watched Git paths that now describe production. Its tunnel and reconciliation must be isolated before restarting it. Its old database is a historical snapshot; recovery requires a fresh, verified copy of production data before moving traffic.

[Cutover evidence & recovery requirements ↗](https://github.com/ryanyychen-home/k3s-server/blob/main/docs/desktop-retirement.md)

---

<a id="operations"></a>

05 / Operations & tradeoffs

## Useful services. One failure domain.

The result is a shared deployment platform for personal applications with versioned configuration, public hostname routing, and documented operations. The VPS cutover verified database integrity, matching table counts, and a fresh backup run.

### Persistence needs a recovery plan.

Persistent volumes preserve data across pod replacements. Mahjong’s daily SQLite backup job validates integrity and retains up to 30 snapshots. Those snapshots share the VPS with the app, so they do not protect against loss of the server. The operations guide calls for regular off-server copies.

[Storage & backup boundaries ↗](https://github.com/ryanyychen-home/k3s-server/blob/main/docs/operations.md#data-and-backups)

### Bound the monitoring footprint.

Prometheus uses explicit scrape targets, resource budgets, and retention of seven days or 4 GB of retained blocks, whichever comes first. Grafana provides VM and application dashboards. Access is protected; alert notifications are not configured.

Workloads, local data, backups, and monitoring share one node. This setup does not provide high availability or independent visibility during a complete VPS outage.

[Monitoring design & limits ↗](https://github.com/ryanyychen-home/k3s-server/blob/main/docs/monitoring.md)

The lesson from this platform: getting containers to start is only one part of operating an app. Configuration ownership, verified data migration, and recovery boundaries need just as much attention.

---

<a id="sites"></a>

06 / Hosted workloads

## Small projects. Real uses.

The apps this server was built for. Track a Mahjong night, practice poker strategy, or organize a credit card wallet.

### [Mahjong Tracker](https://mahjong.uuchen.dev)

**Game night companion**<br />
Pei了U來 麻將館

Keep game night in order. Record results, compare rankings and trends, and work out who owes whom after a session with friends.

- Session history
- Player rankings
- Settlements

[mahjong.uuchen.dev](https://mahjong.uuchen.dev)

**[Open app ↗](https://mahjong.uuchen.dev)** · [Repository ↗](https://github.com/ryanyychen-home/mahjong-tracker)

### [RangeLab](https://poker.uuchen.dev)

**Learn and play**<br />
Poker GTO trainer

Practice GTO decisions in different poker spots, learn the strategy behind each choice, and play for fun. Study solved heads-up spots or play full hands against simulated opponents.

- GTO study spots
- Full-hand practice
- Decision feedback

[poker.uuchen.dev](https://poker.uuchen.dev)

**[Open app ↗](https://poker.uuchen.dev)** · [Repository ↗](https://github.com/ryanyychen-home/poker-gto-trainer)

### [Credit Wallet](https://cards.uuchen.dev)

**Everyday organization**<br />
Private credit card tracker

Keep credit cards, benefits, statement transactions, and spending organized in one private wallet. Review statement imports before saving, or explore the read-only public preview with fictional data.

- Card benefits
- Statement review
- Spending summaries

[cards.uuchen.dev](https://cards.uuchen.dev)

**[Preview app ↗](https://cards.uuchen.dev/preview/)** · [Repository ↗](https://github.com/ryanyychen-home/card-wallet)

---

Toolkit

## The pieces of the platform.

`OVH Cloud` · `Ubuntu Server` · `K3s` · `Kubernetes` · `Traefik` · `Terraform` · `Argo CD` · `Cloudflare Tunnel` · `Prometheus` · `Grafana`

Built and operated by Yu You Chen (Ryan Chen).

All the repositories behind this homelab, from infrastructure to apps, live in the **ryanyychen-home** GitHub organization.

[Browse all homelab repositories ↗](https://github.com/ryanyychen-home)

---

Built and hosted by Yu You Chen (Ryan Chen). A little lab, open to the web.

[ryanyychen-home ↗](https://github.com/ryanyychen-home)

---

[Live landing page ↗](https://landing.uuchen.dev) · [Local preview and deployment documentation](docs/maintaining.md)
