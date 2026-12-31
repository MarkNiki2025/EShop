# Stage 8: Kubernetes on AWS

The shop already runs on a server set up by hand, but not every part of this plan is done. What exists and what differs is in `docs/status.md`.

## Problem

The shop runs only on a developer's computer. It has to open from the internet for a demo, on Kubernetes, without spending more than the free AWS credits, and without exposing what is safe only on a local machine.

The task brief does not require a deployment. Its only related item is a bonus: running in a local Kubernetes. The same manifests cover both.

## Approaches

| Approach | For | Against |
|---|---|---|
| **k3s on one EC2 server, by hand first, Terraform after (chosen)** | Kubernetes and Terraform are learned one at a time; no control plane fee; works on the Free plan | the server is set up and repaired by hand; one server is one point of failure |
| EKS + Terraform | AWS runs the control plane | $0.10 per hour more; two new technologies at once; AWS does not clearly say that the Free plan allows EKS |
| One server with Docker Compose | the least work | no Kubernetes |

## Design

| Part | Choice | Reason |
|---|---|---|
| Manifests | Kustomize: `k8s/base`, `k8s/overlays/local`, `k8s/overlays/aws` | built into `kubectl`; the local overlay is the bonus from the brief |
| Cluster | k3s: k3d on the developer's computer, k3s on the server | the same Kubernetes in both places; Traefik, a load balancer, disks and network policies are included |
| Server | one EC2 `m7i-flex.large` (2 vCPU, 8 GB) with a permanent public address | the largest general type the Free plan allows |
| AWS setup | first by hand in the AWS console, then the same resources in Terraform (`infra/aws`) | Terraform is easier to learn when it describes something already understood |
| Images | built by GitHub Actions, stored in GitHub Container Registry | the repository is public; nothing is built on the developer's full disk or on the small server |
| Entry | Traefik with Let's Encrypt certificates | already part of k3s; works with an own domain and with a free `sslip.io` name |
| Kafka and PostgreSQL | one pod each with a disk on the server, same versions as in Compose | managed MSK and RDS would use up the credits |
| Secrets | Kubernetes `Secret` created from an ignored local file | nothing secret in git or in Terraform state |

Prometheus and Loki run in the cluster too, because `monitoring` reads them. Service names stay the same as in Compose, so addresses and Prometheus targets do not change.

Migrations and topic creation are Jobs that finish before the services start.

`gateway` always has one instance, and a new version starts only after the old one stops: live updates are sent from its memory. The other services start with one instance each.

## Addresses

Three names under one domain: storefront, console and API. They have to share a domain because the login cookies are `SameSite=Strict`. The API address is built into both Next.js images, so the domain is chosen before the images are built.

## What is open to the internet

Traefik passes only the paths listed here. Everything else, including `/metrics`, `/health` and `/ready`, answers 404.

| Name | Paths | Goes to |
|---|---|---|
| storefront, console | all | its Next.js app |
| API | `/auth`, `/products`, `/profile`, `/orders`, `/live-updates`, `/photos`, `/ops` | `gateway` |
| API | `/webhooks/stripe` | `payments` |

- **Kafka:** has no public address. A NetworkPolicy lets in only the backend services and the topics Job; k3s applies these policies itself. This replaces a Kafka login for the demo.
- **PostgreSQL, Prometheus, Loki:** the same rule, only the pods that use them.
- **`trust proxy`:** `gateway` trusts exactly one proxy, Traefik, and the real client address is kept on the way to it. Otherwise all customers share one request limit.
- **Secrets:** new random passwords and `JWT_ACCESS_SECRET`. Stripe stays on test keys, with a new webhook for the public address.
- **Server:** the security group opens 80 and 443 to everyone, SSH and the Kubernetes API only to the owner's IP address.

## Cost

Estimate for Frankfurt: the server about $0.115 per hour, plus its disk and public address. Together about $3 per day, so $100 of credits lasts about a month of continuous work.

On the Free plan the account is suspended when the credits end, and nothing is charged. On the Paid plan the charges go to the card. The plan type is checked first, and a budget alert is created before the server.

A stopped server still pays for its disk and address. After the demo the server, the disk and the address are all deleted.

## Steps

1. **First manifests:** the storefront alone in a local cluster: Deployment, Service, Ingress.
2. **The whole shop in Kubernetes:** configuration and secrets, PostgreSQL and Kafka with disks, Jobs, all services, health checks, memory limits, network policies.
3. **Prepare the code:** `trust proxy` in `gateway`, with a test; a GitHub Actions workflow for the images.
4. **EC2 by hand:** budget alert, server, security group, public address, k3s, then the `aws` overlay with HTTPS.
5. **Check:** the list below.
6. **Terraform:** describe the same resources, create a second server from the code, check it, delete the manual one.

## How to check it

- A paid order with a Stripe test card reaches `confirmed`, and its page updates without a reload.
- `/metrics` on the public API address answers 404; Kafka and PostgreSQL ports do not answer from outside.
- Two clients with different addresses have separate request limits.
- After the Kafka or PostgreSQL pod is deleted or the server restarts, it returns with its data and orders continue.
- The console shows events, logs, topics and service states.

## Limits and open questions

- One server: while it restarts, the shop is down. Deleting it deletes the data.
- Memory use under load has not been measured, and 8 GB has to hold everything. If it is not enough, a second server of the same type joins the cluster.
- Not chosen: an own domain or `sslip.io`.
