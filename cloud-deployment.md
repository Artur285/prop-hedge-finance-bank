# Cloud Deployment Guide

This guide covers deploying the Prop Hedge Finance Bank platform to various cloud providers.

## Table of Contents
- [Docker Deployment](#docker-deployment)
- [AWS Deployment](#aws-deployment)
- [Google Cloud Platform](#google-cloud-platform)
- [Azure Deployment](#azure-deployment)
- [Heroku Deployment](#heroku-deployment)
- [Environment Variables](#environment-variables)
- [Database Setup](#database-setup)

## Docker Deployment

### Local Development with Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild and restart
docker-compose up -d --build
```

### Production Docker Build

```bash
# Build image
docker build -t prop-hedge-finance:latest .

# Run container
docker run -d \
  --name prop-hedge-server \
  -p 5000:5000 \
  -e DATABASE_URL=postgresql://user:pass@host:5432/db \
  -e JWT_SECRET=your-secret-key \
  -e NODE_ENV=production \
  prop-hedge-finance:latest
```

## AWS Deployment

### Option 1: AWS ECS (Elastic Container Service)

1. **Push image to ECR:**
```bash
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com
docker tag prop-hedge-finance:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/prop-hedge-finance:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/prop-hedge-finance:latest
```

2. **Create ECS Task Definition** (use `aws-ecs-task-definition.json`)

3. **Create ECS Service** with:
   - Application Load Balancer
   - Auto-scaling (min: 2, max: 10)
   - Health checks on `/api/health`

### Option 2: AWS Elastic Beanstalk

1. Install EB CLI:
```bash
pip install awsebcli
```

2. Initialize:
```bash
eb init -p docker prop-hedge-finance
```

3. Create environment:
```bash
eb create prop-hedge-prod
```

4. Set environment variables:
```bash
eb setenv DATABASE_URL=postgresql://... JWT_SECRET=... NODE_ENV=production
```

### Option 3: AWS Lambda + API Gateway (Serverless)

See `serverless.yml` configuration file.

## Google Cloud Platform

### Cloud Run Deployment

```bash
# Build and push to GCR
gcloud builds submit --tag gcr.io/PROJECT-ID/prop-hedge-finance

# Deploy to Cloud Run
gcloud run deploy prop-hedge-finance \
  --image gcr.io/PROJECT-ID/prop-hedge-finance \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars DATABASE_URL=...,JWT_SECRET=...,NODE_ENV=production \
  --memory 2Gi \
  --cpu 2 \
  --min-instances 1 \
  --max-instances 10
```

### GKE (Google Kubernetes Engine)

1. Build and push image to GCR
2. Apply Kubernetes manifests:
```bash
kubectl apply -f k8s/
```

## Azure Deployment

### Azure Container Instances

```bash
# Login
az login

# Create resource group
az group create --name prop-hedge-rg --location eastus

# Create container instance
az container create \
  --resource-group prop-hedge-rg \
  --name prop-hedge-server \
  --image prop-hedge-finance:latest \
  --dns-name-label prop-hedge-finance \
  --ports 5000 \
  --environment-variables \
    DATABASE_URL=postgresql://... \
    JWT_SECRET=... \
    NODE_ENV=production
```

### Azure App Service

1. Create App Service:
```bash
az webapp create --resource-group prop-hedge-rg --plan prop-hedge-plan --name prop-hedge-app --deployment-container-image-name prop-hedge-finance:latest
```

2. Configure environment variables:
```bash
az webapp config appsettings set --resource-group prop-hedge-rg --name prop-hedge-app --settings DATABASE_URL=... JWT_SECRET=... NODE_ENV=production
```

## Heroku Deployment

### Using Heroku CLI

```bash
# Login
heroku login

# Create app
heroku create prop-hedge-finance

# Add PostgreSQL addon
heroku addons:create heroku-postgresql:hobby-dev

# Set environment variables
heroku config:set JWT_SECRET=your-secret-key
heroku config:set NODE_ENV=production
heroku config:set CORS_ORIGIN=https://your-frontend-domain.com

# Deploy
git push heroku main

# View logs
heroku logs --tail
```

### Using Container Registry

```bash
# Login to Heroku Container Registry
heroku container:login

# Build and push
heroku container:push web

# Release
heroku container:release web
```

## Environment Variables

### Required Variables

```env
# Server Configuration
NODE_ENV=production
PORT=5000

# Database
DATABASE_URL=postgresql://user:password@host:5432/database

# Security
JWT_SECRET=your-super-secret-jwt-key-min-32-characters

# CORS
CORS_ORIGIN=https://your-frontend-domain.com

# Optional: Cloud Services
CLOUD_PAYMENT_GATEWAY_API_KEY=...
CLOUD_PAYMENT_GATEWAY_SECRET=...
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
```

### Cloud-Specific Variables

**AWS:**
- `AWS_REGION`
- `AWS_S3_BUCKET` (for file storage)
- `AWS_SES_REGION` (for emails)

**GCP:**
- `GOOGLE_CLOUD_PROJECT`
- `GOOGLE_APPLICATION_CREDENTIALS`

**Azure:**
- `AZURE_STORAGE_CONNECTION_STRING`
- `AZURE_STORAGE_CONTAINER`

## Database Setup

### Cloud Database Options

1. **AWS RDS PostgreSQL**
   - Create RDS instance
   - Use connection string: `postgresql://user:pass@rds-endpoint:5432/dbname`

2. **Google Cloud SQL**
   - Create Cloud SQL instance
   - Use connection string: `postgresql://user:pass@/dbname?host=/cloudsql/PROJECT:REGION:INSTANCE`

3. **Azure Database for PostgreSQL**
   - Create Azure Database instance
   - Use connection string: `postgresql://user:pass@server.postgres.database.azure.com:5432/dbname`

4. **Heroku Postgres**
   - Automatically configured when using Heroku addon
   - Access via `DATABASE_URL` environment variable

### Database Migrations

The application auto-creates tables on startup. For production, consider:
- Using migration tools (e.g., Knex.js, TypeORM migrations)
- Running migrations as a separate step before deployment

## Monitoring & Logging

### Recommended Services

1. **Application Monitoring:**
   - AWS CloudWatch
   - Google Cloud Monitoring
   - Azure Application Insights
   - Datadog
   - New Relic

2. **Error Tracking:**
   - Sentry
   - Rollbar
   - Bugsnag

3. **Logging:**
   - AWS CloudWatch Logs
   - Google Cloud Logging
   - Azure Log Analytics
   - ELK Stack

### Health Checks

The application provides a health check endpoint:
- `GET /api/health` - Returns server status

Configure your load balancer/container orchestrator to use this endpoint.

## Scaling

### Horizontal Scaling

- **AWS ECS/EC2:** Use Auto Scaling Groups
- **GCP Cloud Run:** Automatic scaling (configure min/max instances)
- **Azure App Service:** Scale out settings
- **Kubernetes:** Use HPA (Horizontal Pod Autoscaler)

### Vertical Scaling

Adjust container/instance resources:
- Memory: 1GB minimum, 4GB recommended for production
- CPU: 1 vCPU minimum, 2+ vCPU recommended

## Security

1. **SSL/TLS:** Use HTTPS (configure in nginx or load balancer)
2. **Secrets Management:**
   - AWS Secrets Manager
   - Google Secret Manager
   - Azure Key Vault
   - HashiCorp Vault

3. **Network Security:**
   - Use VPC/Private networks
   - Configure security groups/firewalls
   - Enable DDoS protection

4. **Database Security:**
   - Use encrypted connections
   - Restrict database access to application servers only
   - Regular backups

## Backup & Disaster Recovery

1. **Database Backups:**
   - Automated daily backups
   - Point-in-time recovery
   - Cross-region replication

2. **Application Backups:**
   - Container image registry
   - Infrastructure as Code (Terraform/CloudFormation)

## Cost Optimization

1. **Use Reserved Instances** (AWS/Azure)
2. **Auto-scaling** to scale down during low traffic
3. **Spot Instances** for non-critical workloads
4. **CDN** for static assets (CloudFront, Cloud CDN, Azure CDN)

## Support

For deployment issues, check:
- Application logs
- Container logs
- Database connection logs
- Load balancer health checks

