.PHONY: help install build test docker-build docker-run docker-compose-up docker-compose-down clean

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-20s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## Install all dependencies
	npm run install-all

build: ## Build server and client
	npm run build

test: ## Run tests
	npm test

docker-build: ## Build Docker image
	docker build -t prop-hedge-finance:latest .

docker-run: ## Run Docker container
	docker run -d -p 5000:5000 --name prop-hedge-server --env-file server/.env prop-hedge-finance:latest

docker-compose-up: ## Start all services with Docker Compose
	docker-compose up -d

docker-compose-down: ## Stop all Docker Compose services
	docker-compose down

docker-compose-logs: ## View Docker Compose logs
	docker-compose logs -f

docker-clean: ## Remove Docker containers and images
	docker-compose down -v
	docker rmi prop-hedge-finance:latest || true

k8s-deploy: ## Deploy to Kubernetes
	kubectl apply -f k8s/

k8s-delete: ## Delete Kubernetes resources
	kubectl delete -f k8s/

k8s-logs: ## View Kubernetes logs
	kubectl logs -f deployment/prop-hedge-server

clean: ## Clean build artifacts
	rm -rf server/dist client/build node_modules server/node_modules client/node_modules

dev: ## Start development servers
	npm run dev

start: ## Start production server
	npm start

