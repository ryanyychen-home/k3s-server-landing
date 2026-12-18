# Maintaining the landing page

The [README](../README.md) mirrors the visitor-facing content in
[`site/index.html`](../site/index.html), using GitHub-compatible Markdown headings,
tables, and links. Keep both versions in sync when updating the landing page so
reviewers can read the same information even when the server is offline.

## Case study and portfolio connection

The landing page is the K3s App Platform case study. Lead with context and design
choices, then architecture, delivery, migration, operations, and hosted workloads.
Keep the narrative grounded in `k3s-server` source and its Terraform, operations,
desktop-retirement, and monitoring documentation. Link those sources beside the
relevant decisions. Do not present historical cutover evidence as current usage.

The portfolio’s Projects card links directly here as “Explore project” in a new
tab. There is no intermediate portfolio case-study route or return-to-portfolio
link. Keep the shared pastel surfaces, rounded panels, typography hierarchy, and
light/system/dark theme controls when updating the design.

## Interactive architecture

The architecture section is one branching map with shared nodes and directed
connections for hosting, deployments, public traffic, and monitoring. `site/architecture.js`
controls node selection, connection highlighting, and expandable component notes.
Markup and explanations live in `site/index.html`; without JavaScript, the full
map and all notes stay visible. The README includes the same relationships in a
Mermaid diagram and the same component explanations in collapsible sections.

Routes use dedicated saturated colors rather than the pastel surface tokens:
blue solid for Hosting, purple dashed for Deployment, orange dash-dot for Web
traffic, and teal dotted for Monitoring. Match the filter swatches and arrowheads
to the routes. Both themes need contrast against the map; line patterns also
separate the categories without relying on color alone.

The Filter diagram controls are native, labeled checkboxes for Hosting,
Deployment, Web traffic, and Monitoring. All start selected. Any combination is allowed;
the visible graph is the union of connections in the checked categories and
their endpoint nodes. Unrelated nodes and connections are hidden. Filtered
layouts compact the remaining graph and update connection routes, keyboard
positions, screen-reader descriptions, and a live component/connection count.
Clearing every checkbox shows an empty state with instructions.

Filter transitions fade outgoing nodes and routes for 140 ms, then fade incoming
nodes and routes for 220 ms. Retained nodes move to their new positions in
260 ms, so the complete transition takes at most 400 ms. There is no animation
on initial page load. Rapid filter changes cancel unfinished transitions and
apply the latest selection. `prefers-reduced-motion: reduce` disables all diagram
animations and CSS transitions. Enabling that preference during a transition
cancels the animation and applies the final filtered state immediately.

Click a node to highlight its visible incoming and outgoing connections and open
its explanation. Click again, or click blank diagram space, to collapse it.
Clicking the background does not change filters. A filter change closes notes
only if their component disappears. Arrow keys move spatially between visible
nodes; Home and End move to the first or last visible item. Enter or Space
activates a node. Escape and Close dismiss the notes and return focus to the
originating node. Small screens keep the map inside a labeled horizontal scroll
region instead of compressing nodes.

The hero card's Topology, Ingress, and Delivery links open the K3s, Traefik, and
Argo CD explanations. If the node is filtered out, its relevant category is
enabled without clearing other filters. Focus moves to the explanation heading;
Close or Escape returns it to the hero link. Component fragments also work on
direct visits. The inner k3s-server card opens the server repository in a new
tab. Only that inner card and the three section links are interactive; the outer
card has no click action or hover highlight.

Nodes carry `data-node`, `data-x`, and `data-y` attributes. SVG connection groups
carry `data-from`, `data-to`, and `data-connection` attributes. Every node has one
matching component note. When changing the graph, update the SVG routes, the
screen-reader connection list, and the README Mermaid diagram together.
The filtered layouts and route overrides in `site/architecture.js` should be
checked for all 16 category combinations after adding or moving components.

Labels are collected into a separate SVG layer above the routes. After filtering
or resizing, placement checks cards, section headings, other labels, and sampled
points on unrelated routes. Wider labels are placed first. Labels retain their
connection highlighting, filter visibility, and animation behavior. Leave room in
the routes themselves; placement cannot resolve every crowded layout.

The collision checks passed for all 16 filter combinations at 1366×650,
1280×720, 1366×768, and 1100×800: no label/card, label/heading, label/label,
or unrelated route/label intersections, including the RangeLab and Credit Wallet
hosting branches.

Prometheus and Grafana form the monitoring branch. Prometheus connects to the
cluster/exporter, Mahjong, ingress, and tunnel metric targets; Grafana queries
Prometheus. Both run in K3s. Monitoring-only has a compact dedicated layout;
mixed monitoring selections retain the shared overview layout. Source details
come from `k3s-server/docs/monitoring.md` and the two Argo CD Applications.
The Prometheus UI and Grafana dashboard links require Cloudflare Access and
must not be presented as anonymously accessible apps.

On viewports at least 1180 CSS pixels wide, the explorer uses a compact laptop
layout. Node widths, node text sizes, and line thickness are retained; vertical coordinates
and SVG paths are compressed according to viewport height. Node cards omit their
decorative symbols, and the explanation uses a compact two-column layout.
Opening a node aligns the complete panel with the viewport when necessary;
reduced-motion mode makes that alignment immediate. The `#architecture` anchor
points directly to the explorer, with the introductory overview above it.

All 18 explanations were verified with every category selected at 1366×650.
The largest panel was approximately 622 pixels high, including filters, the
complete chart, and the open explanation. All 16 filter combinations were checked
at the four sizes above; the laptop layouts had no horizontal scrolling.
The three hosted-app cards also fit at 390×844 without page-level overflow.
Narrower viewports keep the larger, scrollable map rather than forcing small
text. Recheck these bounds when adding components or longer explanations.

RangeLab is live at `poker.uuchen.dev`. Its card describes learning GTO decisions
and playing for fun. Solved heads-up study spots use precomputed strategies;
full hands use simulated opponents. The VPS serves the browser app and study
data; solver generation runs offline on the owner's PC. Do not imply that all
full-hand decisions are solved or add an application metrics connection without
an actual scrape target.

Credit Wallet is served from `cards.uuchen.dev` (repository: `card-wallet`). The
primary visitor action links to `/preview/`, a public, read-only view with
fictional data. The title links to the private app's sign-in entry point.
Public registration is closed. Its Django workload uses persistent SQLite
storage and daily backup snapshots. Verify a configured Prometheus scrape
target before drawing any application-specific monitoring connection.

The current runtime diagram reflects production on OVH Cloud and Ubuntu. The
retired Windows / Hyper-V setup is historical context, not the active host.
Check the server repository before changing the diagram's relationships.

## Search metadata

`site/index.html` includes a canonical URL, search and social descriptions, and
JSON-LD describing the site, Ryan Chen's name variants, and the hosted app list.
Keep these descriptions and the JSON-LD `ItemList` in sync with visible content
when adding apps. The requested keyword spellings are included in metadata;
Google does not use the meta keywords tag for ranking.

`site/robots.txt` allows crawling and points to `site/sitemap.xml`. If the landing
page moves to another hostname, update these files together with the canonical,
Open Graph URL, and JSON-LD URLs. Only list public pages in the sitemap.

To list another deployed app, add a `site-card` article to the `site-grid` in
`site/index.html`. Include its name, description, public HTTPS address, and a
separate repository link. External links open in new tabs. The
grid adapts to additional cards and smaller screens without JavaScript.

## Local preview

Serve `site/` as the document root from the repository directory:

```sh
python3 -m http.server 8080 --directory site
```

Then visit <http://localhost:8080/>.

## Kubernetes deployment

The container uses `nginx/default.conf` to serve every site file with
`Cache-Control: no-cache`. Browsers may store files but must revalidate them before
reuse during normal navigation. Nginx keeps ETag and Last-Modified validators,
allowing unchanged files to return `304 Not Modified` without a response body.
`site/freshness.js` also reloads pages restored from the back/forward cache, which
otherwise bypasses HTTP revalidation. It does not reload normal page visits.

The Docker build gives CSS, the favicon, and both site scripts
content-hashed URLs in the generated HTML. An asset change produces a new URL,
avoiding old copies cached before this policy was enabled. Original filenames
remain available for local preview and older pages. Generated assets stay in
the container image; source files do not need manual version bumps.

The Python preview server above does not load the nginx configuration. To check
the production cache policy locally with Docker:

```sh
docker build -t k3s-server-landing:preview .
docker run --rm -p 127.0.0.1:8081:8080 k3s-server-landing:preview
```

Check `/`, `/index.html`, and the asset URLs for `Cache-Control: no-cache`, then send an
`If-None-Match` header containing the response's ETag to verify a `304` response.
The publishing workflow checks this in the built container before updating the
deployment manifest, including with the production read-only filesystem.
Cloudflare must preserve `no-cache` for HTML. It currently sets a four-hour
browser TTL for CSS, SVG, and JavaScript even when the origin asks for
revalidation. Content-hashed URLs make that safe: changed asset contents get a
new address in the revalidated HTML. Public checks should verify HTML's cache
policy and compare each versioned asset's content hash with its filename.
Cloudflare may omit ETag on compressed HTML; use Last-Modified as the validator
in that case.

This policy applies once the browser receives the updated HTML. Existing cached
HTML may require a one-time refresh during the transition. An already-open page
is not live-updated when a deployment completes.

GitHub Actions builds `site/` into an unprivileged nginx image and publishes it
to GitHub Container Registry. The workflow tags the image with the Git commit,
updates `k8s/deployment.yaml`, and commits that immutable version back to `main`.
Argo CD then reconciles the new Deployment image.

The package is published at:

```text
ghcr.io/ryanyychen-home/k3s-server-landing
```

The package must be public for anonymous image pulls. If it remains private,
configure an `imagePullSecret` in the `k3s-server-landing` namespace instead.

Render the manifests locally:

```sh
kubectl kustomize k8s
```

Argo CD deploys the repository into the `k3s-server-landing` namespace. The
Traefik hostname is `landing.uuchen.dev`. The platform's Cloudflare Tunnel routes
public requests to Traefik, with public HTTPS terminated at Cloudflare.
