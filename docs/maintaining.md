# Maintaining the landing page

The [README](../README.md) mirrors the visitor-facing content in
[`site/index.html`](../site/index.html), using GitHub-compatible Markdown headings,
tables, and links. Keep both versions in sync when updating the landing page so
reviewers can read the same information even when the server is offline.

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

The Docker build gives CSS, the favicon, and the history-restoration script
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
