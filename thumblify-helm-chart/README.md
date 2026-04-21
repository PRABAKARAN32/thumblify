![Helm](https://img.shields.io/badge/Helm-Chart-0F1689)
![Kubernetes](https://img.shields.io/badge/Kubernetes-AKS-326CE5)
![Azure](https://img.shields.io/badge/Cloud-Azure-0078D4)
![Secrets](https://img.shields.io/badge/Secrets-Azure%20Key%20Vault-yellow)
![CSI](https://img.shields.io/badge/CSI-Secrets%20Store-green)

# ☸️ Thumblify — Helm Chart

This is the Helm chart for deploying the Thumblify application on Azure Kubernetes Service (AKS). It handles everything — frontend, backend, ingress routing, and secrets pulled from Azure Key Vault via the CSI driver.

No secrets are stored in this repo. No secrets are stored in GitLab CI/CD. Everything is identity-based.

---

## 📁 Chart Structure

```
thumblify-helm-chart/
├── Chart.yaml
├── values.yaml              # Default values
├── values-dev.yaml          # Dev environment overrides
├── values-prod.yaml         # Prod environment overrides
└── templates/
    ├── frontend-deployment.yaml
    ├── frontend-service.yaml
    ├── backend-deployment.yaml
    ├── backend-service.yaml
    ├── ingress.yaml
    └── secret-provider-class.yaml
```

---

## ⚙️ How It Works

The chart deploys the frontend and backend as separate Kubernetes Deployments, exposes them via Services, and routes external traffic through an Nginx Ingress Controller. Secrets are fetched from Azure Key Vault at pod startup using the CSI Secrets Store driver — no manual `kubectl create secret` needed.

```
GitLab CI/CD
   ↓
Helm Deploy
   ↓
Kubernetes Pod starts
   ↓
CSI Driver triggered
   ↓
Managed Identity authenticates
   ↓
Fetches secrets from Azure Key Vault
   ↓
Secrets mounted at /etc/secrets inside the container
```

---

## 🌍 Environments

There are two environments — `dev` and `prod` — each with their own namespace, ingress hosts, replica count, and Key Vault.

| Config | Dev | Prod |
|---|---|---|
| Namespace | `dev` | `prod` |
| Frontend URL | `dev-thumblify.prabakaran.tech` | `thumblify.prabakaran.tech` |
| Backend URL | `dev-apithumblify.prabakaran.tech` | `apithumblify.prabakaran.tech` |
| Replicas | `1` | `3` |
| Key Vault | `thumblify-dev-kv` | `thumblify-production-kv` |

---

## 🚀 Deploying

### Prerequisites
- AKS cluster up and running
- Nginx Ingress Controller installed
- CSI Secrets Store driver installed on the cluster
- Azure Key Vault created with all secrets added
- Managed Identity assigned with `Key Vault Secrets User` role

### Deploy to Dev

```bash
helm upgrade --install thumblify ./thumblify-helm-chart \
  --namespace dev \
  --create-namespace \
  --values thumblify-helm-chart/values-dev.yaml
```

### Deploy to Production

```bash
helm upgrade --install thumblify ./thumblify-helm-chart \
  --namespace prod \
  --create-namespace \
  --values thumblify-helm-chart/values-prod.yaml
```

### Uninstall

```bash
helm uninstall thumblify --namespace dev
# or
helm uninstall thumblify --namespace prod
```

---

## 🔐 Secrets Management

All secrets are stored in **Azure Key Vault** and mounted into pods at runtime via the **CSI Secrets Store driver**. The pods authenticate using **VM Managed Identity** — no client credentials are needed anywhere.

### Secrets stored in Key Vault

| Secret Name | Description |
|---|---|
| `backend-url` | Backend API base URL |
| `mongodb-uri` | MongoDB connection string |
| `session-secret` | Express session secret |
| `cloudinary-url` | Cloudinary connection URL |
| `gemini-api-key` | Gemini API key |
| `allowed-origins` | CORS allowed origins |

### Granting access to Key Vault

The Managed Identity needs the `Key Vault Secrets User` role on the Key Vault:

```bash
az role assignment create \
  --assignee <MANAGED_IDENTITY_CLIENT_ID> \
  --role "Key Vault Secrets User" \
  --scope /subscriptions/<SUBSCRIPTION_ID>/resourceGroups/<RESOURCE_GROUP>/providers/Microsoft.KeyVault/vaults/<KEY_VAULT_NAME>
```

Without this, pods will fail with a `403 Forbidden` error on startup.

### How secrets are mounted

The `SecretProviderClass` tells the CSI driver which secrets to fetch and from which Key Vault:

```yaml
apiVersion: secrets-store.csi.x-k8s.io/v1
kind: SecretProviderClass
metadata:
  name: thumblify-secrets
spec:
  provider: azure
  parameters:
    useVMManagedIdentity: "true"
    keyvaultName: "{{ .Values.keyvault.name }}"
    tenantId: "{{ .Values.keyvault.tenantId }}"
```

Both frontend and backend pods mount the secrets at `/etc/secrets` as read-only files.

---

## 🌐 Ingress

Traffic is routed through the Nginx Ingress Controller. The backend ingress has CORS configured so the frontend can talk to the API cross-origin.

| Route | Service | Port |
|---|---|---|
| `thumblify.prabakaran.tech` | `thumblify-frontend-service` | `80` |
| `apithumblify.prabakaran.tech` | `thumblify-backend-service` | `3000` |

CORS is handled at the ingress level — allowed origins are pulled from Key Vault via the `allowed-origins` secret.

---

## 📦 values.yaml Reference

```yaml
namespace: dev

image:
  backend:
    repository: prabakaran32/thumblify-backend
    tag: latest
  frontend:
    repository: prabakaran32/thumblify-frontend
    tag: latest

replicaCount: 3

ingress:
  frontendHost: "thumblify.prabakaran.tech"
  backendHost: "apithumblify.prabakaran.tech"
  corsAllowOrigin: "https://thumblify.prabakaran.tech"

keyvault:
  name: "thumblify-dev-kv"
  tenantId: "your-tenant-id"
```

Override any of these per environment using `values-dev.yaml` or `values-prod.yaml`.

---

## 🧠 Why This Approach

The secret management went through a few iterations before landing here. The short version:

- Started with `kubectl create secret` — manual, not idempotent, secrets sitting in GitLab CI/CD variables
- Moved secrets to Azure Key Vault — better, but still needed a Kubernetes secret to authenticate
- Final approach: **VM Managed Identity** — the pod's identity is the credential, no secrets needed anywhere in the pipeline

The key insight is that **Helm deploys resources, it doesn't manage secrets**. The CSI driver handles secrets at runtime, completely separate from the deployment process.