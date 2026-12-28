# Production AWS & Edge Deployment Reference

This guide maps every local component in `meridian-store/` to the enterprise cloud stack in your architecture table.

| Layer | Local Component | Production Target | Notes |
| --- | --- | --- | --- |
| **Frontend** | `frontend/` (HTML5, CSS3, JS + Redux-style `store.js`) | S3 static origin behind CloudFront / Akamai; React/TypeScript on newer flows | Keep modular UI components decoupled behind APIs so select surfaces can migrate independently to React/TypeScript. |
| **Backend & Services** | `backend/server.py` (Python 3.13) + `gateway/server.js` (Node.js BFF) | AWS EC2 / ECS Fargate inside private VPC subnets, EBS for stateful nodes | Route high-throughput catalog/checkout APIs to Python/Java services; keep Node.js BFFs for edge-oriented flows. |
| **Relational DB** | `data/meridian.sqlite3` executing `data/schema.sql` | Amazon RDS MySQL (Multi-AZ) | `schema.sql` uses standard MySQL-compatible DDL for products, orders, and order_items. |
| **Key-Value Store** | `data/dynamodb_kv.json` (`DynamoKVStore`) | Amazon DynamoDB | Stores low-latency carts, sessions, wishlists, and A/B experiment assignments keyed by `session_id`. |
| **Object Storage** | `data/s3_bucket/` (`S3ObjectStore`) | Amazon S3 (`meridian-prod-assets-*`) | Houses static assets (`assets/`) and immutable JSON order receipts (`receipts/`). |
| **Warehouse & Events** | `data/redshift_events.jsonl` (`RedshiftWarehouse`) | Amazon Kinesis Data Streams → Firehose → Amazon Redshift | Replace append-only file writes in `RedshiftWarehouse.ingest_event()` with `boto3` Kinesis `PutRecord`. |
| **Edge & Networking** | `gateway/server.js` (`Alt-Svc: h3`, `X-Edge-Cache`) | Route 53 → Akamai / CloudFront (HTTP/3) → AWS API Gateway → VPC ALB | Static assets and public GET `/api/products` benefit from CDN micro-caching; CloudWatch captures latency/p95/status metrics. |
| **AI, Search & Analytics** | `backend/services.py` (`SearchService`, `RecommendationService`, `PricingService`) | Dedicated ranking/search cluster, Amazon SageMaker endpoints, Adobe Analytics, A/B platform | Every intelligent capability is already isolated behind REST endpoints (`/api/search`, `/api/recommendations`, `/api/pricing`, `/api/ab-test`). |
