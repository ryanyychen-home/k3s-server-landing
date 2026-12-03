# K3s Homelab

**k3s-server** · [Sites](#sites) · [The server](#architecture) · [Repositories ↗](https://github.com/ryanyychen-home) · [Personal website ↗](https://uuchen.dev)

Ryan Chen’s home server

# A home for things I build.

Personal projects, running on my own hardware. This is the hub for apps I host on a small K3s cluster at home, and a look at the infrastructure that keeps them running.

**[Browse all homelab repos ↗](https://github.com/ryanyychen-home)** · [Explore the sites ↓](#sites)

Curious how it’s built? Explore the apps, infrastructure, and deployment configuration in [ryanyychen-home ↗](https://github.com/ryanyychen-home).

> built at home / shared on the web
>
> Small footprint. Room to experiment.
>
> **k3s-server**<br />
> Personal apps · hands-on learning<br />
> Homelab

| Topology | Ingress | Delivery |
| --- | --- | --- |
| Single node | Traefik | Argo CD |

---

<a id="sites"></a>

Hosted here

## Small projects. Real uses.

The apps this server was built for. Start with Mahjong, and check back as the collection grows.

### [Mahjong Tracker](https://mahjong.uuchen.dev)

**Game night companion**<br />
Pei了U來 麻將館

Keep game night in order. Record results, compare rankings and trends, and work out who owes whom after a session with friends.

- Session history
- Player rankings
- Settlements

[mahjong.uuchen.dev](https://mahjong.uuchen.dev)

**[Open app ↗](https://mahjong.uuchen.dev)** · [Repository ↗](https://github.com/ryanyychen-home/mahjong-tracker)

Always a work in progress

### One server.<br />More ideas to come.

This is where new apps land as I build and deploy them. Each project is another chance to make something useful and learn along the way.

[Meet the person behind it ↗](https://uuchen.dev)

---

<a id="architecture"></a>

Behind the sites

## A small server.<br />A hands-on playground.

K3s is a lightweight version of Kubernetes (k8s), the platform that runs these apps. Mine lives in an Ubuntu virtual machine on a Windows PC. It’s a place to build useful tools and learn how to run them, from the first deployment to everyday updates.

| | Layer | | |
| --- | --- | --- | --- |
| 05 | **Applications** | Frontend and backend workloads | Workloads |
| 04 | **Platform** | Argo CD · Traefik · Kubernetes Services | GitOps |
| 03 | **K3s** | Single control-plane and worker node | Cluster |
| 02 | **Ubuntu Server** | Lean virtual-machine operating system | Guest |
| 01 | **Windows + Hyper-V** | Physical host and virtualization | Host |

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

Delivery pipeline

## Git is the control surface.

Terraform bootstraps the platform. Argo CD keeps the apps in sync with their configuration in Git, so updates follow a repeatable path.

| 1 · Change | 2 · Reconcile | 3 · Serve |
| --- | --- | --- |
| Application or infrastructure configuration is updated in Git. | Argo CD detects drift and applies the declared manifests. | K3s schedules the workload and Traefik routes the request. |

[Explore the server configuration on GitHub ↗](https://github.com/ryanyychen-home/k3s-server)

---

Toolkit

## The pieces of the platform.

`Windows` · `Hyper-V` · `Ubuntu Server` · `K3s` · `Kubernetes` · `Traefik` · `Terraform` · `Argo CD` · `Cloudflare Tunnel`

I’m Ryan Chen (Yu You Chen), also known as Ryan, Yu You, UU, UU Chen, and uuchen. This homelab lives at landing.uuchen.dev; my personal website is [uuchen.dev ↗](https://uuchen.dev).

All the repositories behind this homelab, from infrastructure to apps, live in the **ryanyychen-home** GitHub organization.

[Browse all homelab repositories ↗](https://github.com/ryanyychen-home)

---

Built and hosted by Ryan Chen. A little lab, open to the web.

[uuchen.dev ↗](https://uuchen.dev) · [ryanyychen-home ↗](https://github.com/ryanyychen-home)

---

[Live landing page ↗](https://landing.uuchen.dev) · [Local preview and deployment documentation](docs/maintaining.md)
