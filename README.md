![Docker](https://img.shields.io/badge/Docker-Containerized-blue)
![Kubernetes](https://img.shields.io/badge/Kubernetes-Orchestrated-blue)
![CI/CD](https://img.shields.io/badge/CI%2FCD-GitLab-orange)
![Azure](https://img.shields.io/badge/Cloud-Azure-0078D4)
![Node.js](https://img.shields.io/badge/Backend-Node.js-339933)
![React](https://img.shields.io/badge/Frontend-React-61DAFB)
![Monitoring](https://img.shields.io/badge/Monitoring-Prometheus%20%2B%20Grafana-E6522C)

# 🖼️ Project Thumblify

## 📌 Overview

Thumblify is an AI-powered thumbnail generator built for social media platforms like YouTube, Instagram, and Facebook. You give it a prompt, it gives you a clean, styled thumbnail — simple as that.

I built this as a full DevOps project, so it's not just the app. It covers the entire lifecycle: local dev, containerization, CI/CD pipelines, Kubernetes deployment on Azure, secrets management, and production monitoring with Prometheus and Grafana. The goal was to build something production-grade, not just something that works on my machine.

## ✨ Features

- 🎨 AI-generated thumbnails using Gemini API
- 📐 Multiple aspect ratio support (YouTube, Instagram, Facebook)
- 🎭 Customizable styles and color themes
- ☁️ Cloud image storage with Cloudinary
- 🔐 Secure session handling and authentication
- 🚀 Full CI/CD pipeline with GitLab (Lint → Test → Build → Deploy)
- ☸️ Kubernetes deployment on AKS with Helm
- 🔑 Secrets managed via Azure Key Vault with CSI driver
- 📊 Production monitoring with Prometheus and Grafana

## 🛠️ Tech Stack

### Frontend
- React + TypeScript (Vite)

### Backend
- Node.js + TypeScript

### Database
- MongoDB

### DevOps & Cloud
- Docker
- Kubernetes — Azure Kubernetes Service (AKS)
- Helm (package management)
- GitLab CI/CD
- Azure Cloud + Azure Key Vault

### Monitoring
- Prometheus
- Grafana

### Third-Party Services
- Gemini API — image generation
- Cloudinary — image storage and delivery

## 🏗️ Application Architecture

The frontend (React) talks to a Node.js/TypeScript backend which handles all the heavy lifting — calling Gemini for image generation, storing assets in Cloudinary, and persisting data in MongoDB.

![Architecture Diagram](project_images/ToolStack.png)

## ⚙️ Running Locally

### Prerequisites
- Node.js v18+
- MongoDB running locally or a MongoDB Atlas URI
- A `.env` file configured for both frontend and backend (see Environment Variables section)

### 1. Clone the repository

```bash
git clone https://gitlab.com/prabakaranabcabc/thumblify.git
cd thumblify
```

### 2. Setup and run the Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`

![Frontend Running](project_images/frontend_img.png)

### 3. Setup and run the Backend

```bash
cd backend
npm install
npm start
```

Backend runs at `http://localhost:3000`

![Backend Running](project_images/backend_img.png)

## 🐳 Docker

Both services are built as Docker images and configured entirely through environment variables at **runtime** — no values are baked into the image at build time.

### Build the Images

```bash
# Build frontend image
docker build -t my-frontend ./frontend

# Build backend image
docker build -t my-backend:v1 ./backend
```

### Run the Frontend

```bash
docker run -p 3000:80 \
  -e BASE_URL=http://localhost:3000 \
  my-frontend
```

> The frontend dynamically picks up `BASE_URL` at container startup, so you can point it to any backend without rebuilding the image.

### Run the Backend

```bash
docker run -d \
  -p 3000:3000 \
  -e PORT=3000 \
  -e MONGODB_URI="your_mongodb_uri" \
  -e SESSION_SECRET="your_session_secret" \
  -e GEMINI_API_KEY="your_gemini_api_key" \
  my-backend:v1
```

> All config is passed at runtime via `-e` flags. Never hardcode real credentials — use your own values here.

## ☸️ Kubernetes Deployment (Helm)

The app is deployed on Azure Kubernetes Service (AKS) using Helm charts. There are two separate environments — `dev` and `prod` — each with their own namespace and Key Vault.

### Deploy to Dev

```bash
helm upgrade --install thumblify-dev ./helm/thumblify \
  --namespace dev \
  --values helm/thumblify/values.dev.yaml
```

### Deploy to Production

```bash
helm upgrade --install thumblify-prod ./helm/thumblify \
  --namespace prod \
  --values helm/thumblify/values.prod.yaml
```

### Dev Environment (AKS)

Traffic hits `dev-thumblify.prabakaran.tech`, goes through the Nginx Ingress Controller, and routes to frontend and backend pods. Secrets are pulled from `thumblify-dev-kv` via Azure CSI driver.

![Dev Architecture](project_images/dev.png)

### Production Environment (AKS)

Same setup but scaled up with multiple pod replicas. Traffic routes through `thumblify.prabakaran.tech` for the frontend and `apithumblify.prabakaran.tech` for the backend. Secrets are pulled from `thumblify-production-kv` via the CSI driver. Prometheus scrapes metrics from the cluster and Grafana is exposed at `grafana.prabakaran.tech` for dashboards.

![Prod Architecture](project_images/prod.png)

## 📊 Monitoring

Production is monitored using **Prometheus** and **Grafana**, both running inside the AKS cluster.

- Prometheus scrapes metrics from the frontend and backend pods
- Grafana visualizes the metrics and is accessible at `grafana.prabakaran.tech`
- Dashboards cover things like request rates, pod health, memory and CPU usage

To access Grafana locally via port-forward:

```bash
kubectl port-forward svc/grafana 3001:80 -n monitoring
```

Then open `http://localhost:3001` in the browser.

## 🚀 CI/CD Pipeline (GitLab)🚀 From "just an app" to a production-ready system — here's what I built and learned.
So a few weeks back, I came across a YouTube tutorial on building an AI thumbnail generator. Instead of just following along and calling it done, I thought — what if I actually deploy this thing properly?
That one decision turned into one of the most hands-on learning experiences I've had.
The app itself is called Thumblify — it generates thumbnails for YouTube, Instagram, and Facebook using AI. The frontend is React, backend is TypeScript, and it uses Gemini AI, Cloudinary, and MongoDB under the hood.
But honestly? The app was just the starting point.
The real challenge was everything that came after — making it actually production-ready.
Here's what I worked on independently:
🐳 Containerized everything with Docker
🔁 Built a full CI/CD pipeline on GitLab — lint, test, build, security scan, helm package, deploy
☸️ Deployed on Azure Kubernetes Service (AKS) with Helm charts
🔐 Wired up Azure Key Vault with CSI driver for secrets management
📊 Set up Prometheus + Grafana for monitoring
And trust me — none of it went smoothly the first time 😅
Kubernetes threw errors I'd never seen. The pipeline broke in places I didn't expect. Secrets management was a rabbit hole. But every failure was actually a lesson in disguise, and I came out the other side with a much clearer picture of how real-world deployments work.
I'll just be posting breakdowns of the specific problems I hit and how I solved them in the upcoming days.
🌐 Live demo: https://thumblify.prabakaran.tech
💻 Source: https://gitlab.com/prabakaranabcabc/thumblify.git
Would genuinely love feedback from anyone who's worked with AKS, GitLab CI, or Kubernetes in production. Always looking to improve! 🙌
#DevOps #Kubernetes #Docker #GitLabCI #Azure #AKS #CICD #Helm #ReactJS #TypeScript #CloudNative #LearningInPublic #OpenToWork #SoftwareEngineering #BuildInPublic

The pipeline runs automatically on every push. Here's what happens stage by stage:

1. **Setup** — Install dependencies for both frontend and backend
2. **Lint** — ESLint checks on both services in parallel
3. **Test** — Run unit tests for frontend and backend
4. **Build** — Compile TypeScript and build the React app
5. **Docker Build** — Build and tag Docker images for both services
6. **Security Scan** — SAST scan, Docker image scan, and dependency audits (frontend + backend)
7. **Push to Docker Hub** — Push verified images
8. **Helm Package & Push** — Package Helm chart and push to registry
9. **Deploy to Dev** — Automatic deploy to the dev environment
10. **Integration Testing** — Run integration tests against the dev environment
11. **Manual Approval** — Someone has to click approve before it goes to prod
12. **Deploy to Production** — Final deploy to AKS prod namespace

![CI/CD Pipeline](project_images/pipeline.png)

## 🔐 Environment Variables

### Frontend — `frontend/.env`

```env
# Used during local development (build time)
VITE_BASE_URL=http://localhost:3000
```

> In Docker/Kubernetes, `BASE_URL` is passed as a runtime environment variable instead,
> so the image doesn't need to be rebuilt when the backend URL changes.

### Backend — `backend/.env`

```env
SESSION_SECRET=your_session_secret
MONGODB_URI=your_mongodb_uri
GEMINI_API_KEY=your_gemini_api_key
CLOUDINARY_URL=your_cloudinary_url
```

> In production, these secrets are **not** stored in `.env` files. They're managed in Azure Key Vault and mounted into the pods at `/etc/secrets` via the CSI secrets store driver.

## 📸 Screenshots - Webpage

![Webpage Image](project_images/webpage1.png)
![Webpage Image](project_images/webpage2.png)

## 🌐 Live Demo

👉 [https://thumblify.prabakaran.work](https://thumblify.prabakaran.work)
