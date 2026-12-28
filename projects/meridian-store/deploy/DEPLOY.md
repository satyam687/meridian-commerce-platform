# Deployment Guide — Meridian.in

Meridian.in has zero external Python/Node dependencies and ships ready to deploy in three ways.

## 1. Docker Compose (Recommended — Any VPS / AWS EC2)
```bash
cd meridian-store
docker compose up --build -d
```
- Public entrypoint (Node.js Gzip + Rate-Limit Edge Gateway): **http://YOUR_SERVER_IP:3000**
- Health checks:
  - Gateway: `http://localhost:3000/gateway/health`
  - Origin: `http://localhost:8000/api/health`
- Persistent data (SQLite DB, DynamoDB KV JSON, S3 receipts, Redshift JSONL) is stored inside the named Docker volume `meridian_data`.
- Stop: `docker compose down`

## 2. Cloud Hosting via Render Blueprint
1. Push `meridian-store/` to a GitHub repository.
2. Open Render → **New → Blueprint** and select the repo (`render.yaml` is detected automatically).
3. Render builds and launches `meridian-backend` and `meridian-gateway`.

## 3. AWS Production Architecture
See [aws-reference.md](aws-reference.md) for the exact 1:1 mapping from local services to:
- **Frontend** → S3 + CloudFront / Akamai (HTTP/3)
- **Compute** → EC2 / ECS Fargate in private VPC subnets + EBS
- **Databases** → RDS MySQL (`data/schema.sql`), DynamoDB, S3, Kinesis → Redshift
- **Observability & AI** → CloudWatch, SageMaker, A/B experimentation
