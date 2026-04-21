# MedGrind v2 - Makefile for easy environment management

.PHONY: dev test prod build-dev build-prod clean logs shell-server shell-client

## ── Development ──────────────────────────────────────────────
dev:
	@echo "Starting dev environment..."
	docker compose up --build

dev-bg:
	docker compose up --build -d

dev-down:
	docker compose down

## ── Test ─────────────────────────────────────────────────────
test:
	docker compose -f docker-compose.test.yml up --build --abort-on-container-exit

test-down:
	docker compose -f docker-compose.test.yml down -v

## ── Server-only local dev (no Docker) ───────────────────────
server-local:
	cd server && NODE_ENV=development node src/app.js

server-watch:
	cd server && NODE_ENV=development node --watch src/app.js

client-local:
	cd client && npm run dev

## ── Tests ────────────────────────────────────────────────────
run-tests:
	cd server && npm test

run-tests-unit:
	cd server && npm run test:unit

## ── Build ────────────────────────────────────────────────────
build-client:
	cd client && npm run build

## ── Utilities ────────────────────────────────────────────────
logs:
	docker compose logs -f

logs-server:
	docker compose logs -f server

logs-client:
	docker compose logs -f client

shell-server:
	docker compose exec server sh

shell-mongo:
	docker compose exec mongo mongosh

clean:
	docker compose down -v
	docker system prune -f

## ── Install ──────────────────────────────────────────────────
install:
	cd server && npm install
	cd client && npm install

help:
	@echo "MedGrind v2 commands:"
	@echo "  make dev          - Start full dev stack (Docker)"
	@echo "  make dev-down     - Stop dev stack"
	@echo "  make test         - Run test stack"
	@echo "  make server-watch - Run server locally with hot reload"
	@echo "  make client-local - Run client locally"
	@echo "  make run-tests    - Run Jest tests"
	@echo "  make logs         - Tail all container logs"
	@echo "  make clean        - Stop and clean up all containers/volumes"
	@echo "  make install      - npm install for server + client"
