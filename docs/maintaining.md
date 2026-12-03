# Maintaining the landing page

The [README](../README.md) mirrors the visitor-facing content in
[`site/index.html`](../site/index.html), using GitHub-compatible Markdown headings,
tables, and links. Keep both versions in sync when updating the landing page so
reviewers can read the same information even when the server is offline.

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
