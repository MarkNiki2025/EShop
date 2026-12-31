# Stage 8: Kubernetes on AWS

This is a plan: nothing described here exists yet.

## Problem

The shop runs only on a developer's computer. It has to open from the internet for a demo, on Kubernetes, without spending more than the free AWS credits, and without exposing what is safe only on a local machine.

The task brief does not require a deployment. Its only related item is a bonus: running in a local Kubernetes. The same manifests cover both.

## Approaches

| Approach | For | Against |
|---|---|---|
| **EKS + Terraform (chosen for this plan)** | AWS runs the control plane; one command creates everything and one deletes it | $0.10 per hour for the control plane |
| k3s on one EC2 server | no control plane fee | the cluster is installed and repaired by hand; the largest server of the Free plan has 8 GB for everything |
| One server with Docker Compose | the least work | no Kubernetes |

## Design

| Part | Choice | Reason |
|---|---|---|
| Manifests | Kustomize: `k8s/base`, `k8s/overlays/local`, `k8s/overlays/aws` | built into `kubectl`; the local overlay is the bonus and the rehearsal before AWS |
| Infrastructure | Terraform in `infra/aws`: network, EKS, nodes, add-ons, budget alert | the cluster is deleted after a demo and created again |
| Nodes | 2 x `m7i-flex.large` (2 vCPU, 8 GB each) in one availability zone | the largest general type the Free plan allows; a disk can be attached only inside its own zone |
| Network | public subnets in two zones, no NAT gateway | EKS needs two zones; NAT is an extra hourly cost. Security groups close the nodes from the internet |
| Images | built by GitHub Actions, stored in GitHub Container Registry | the repository is public; nothing is built on the developer's full disk and no AWS key is stored in GitHub |
| Entry | one Network Load Balancer, Traefik, cert-manager with Let's Encrypt | works with an own domain and with a free `sslip.io` name |
| Kafka and PostgreSQL | one pod each with an EBS disk, same versions as in Compose | managed MSK and RDS would use up the credits faster |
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

- **Kafka:** has no public address. A NetworkPolicy lets in only the backend services and the topics Job. Network policies are switched on in the VPC CNI add-on. This replaces a Kafka login for the demo.
- **PostgreSQL, Prometheus, Loki:** the same rule, only the pods that use them.
- **`trust proxy`:** `gateway` trusts exactly one proxy, Traefik, and the real client address is kept on the way to it. Otherwise all customers share one request limit.
- **Secrets:** new random passwords and `JWT_ACCESS_SECRET`. Stripe stays on test keys, with a new webhook for the public address.
- **Kubernetes API:** open only to the owner's IP address.

## Cost

Estimate for Frankfurt: control plane $0.10 per hour and two nodes about $0.23 per hour, plus the load balancer, disks and public addresses. Together about $9 to $10 per day, so $100 of credits lasts about 10 days of continuous work.

On the Free plan the account is suspended when the credits end, and nothing is charged. On the Paid plan the charges go to the card. The plan type is checked first, and a budget alert is created before the cluster.

The cluster is deleted after every demo. The load balancer and the disks are created by Kubernetes, not by Terraform, so they are removed before `terraform destroy`; otherwise they stay and cost money.

## Steps

1. **Prepare the code:** `trust proxy` in `gateway`, with a test.
2. **Images:** a GitHub Actions workflow that builds and publishes them.
3. **Local Kubernetes:** base manifests and the local overlay; a paid order passes from checkout to `confirmed`.
4. **Terraform:** written and checked with `terraform plan`. Creates nothing.
5. **First start on AWS:** only after the owner approves the plan output and the cost.
6. **Check and delete:** the list below, then remove everything and confirm that no paid resource is left.

## How to check it

- A paid order with a Stripe test card reaches `confirmed`, and its page updates without a reload.
- `/metrics` on the public API address answers 404; Kafka and PostgreSQL ports do not answer from outside.
- Two clients with different addresses have separate request limits.
- After the Kafka or PostgreSQL pod is deleted, it returns with its data and orders continue.
- The console shows events, logs, topics and service states.

## Limits and open questions

- One Kafka and one PostgreSQL: while a node is being replaced, the shop waits. Deleting the cluster deletes the data.
- Not confirmed: that the Free plan allows EKS. AWS does not say it clearly; other people run EKS on it with this node type. If AWS refuses, the choice is the Paid plan or k3s.
- Not confirmed: the CPU limit of the new account, at least 4 vCPU are needed.
- Memory use under load has not been measured. The local run shows whether two nodes are enough.
- Not chosen: an own domain or `sslip.io`.
