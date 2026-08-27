.DEFAULT_GOAL := help
.PHONY: help setup install env dev dev-server dev-web migrate seed test typecheck check build clean reset

SERVER := server
WEB := web

help:
	@echo ""
	@echo "  make setup       install dependencies and create server/.dev.vars"
	@echo "  make dev         run the API and the web app together"
	@echo "  make migrate     apply migrations to the configured database"
	@echo "  make seed        add a job source        (see scripts/seed.mjs)"
	@echo "  make check       typecheck and test both projects"
	@echo "  make build       production build of both projects"
	@echo "  make reset       delete local database and build output"
	@echo ""
	@echo "  API  http://127.0.0.1:8787      web  http://localhost:5173"
	@echo ""

setup: install env
	@echo ""
	@echo "Next: put your Turso URL and Groq key in $(SERVER)/.dev.vars,"
	@echo "then run 'make migrate' and 'make dev'."

install:
	cd $(SERVER) && npm install
	cd $(WEB) && npm install

env:
	@if [ -f $(SERVER)/.dev.vars ]; then \
		echo "$(SERVER)/.dev.vars already exists, leaving it alone"; \
	else \
		cp $(SERVER)/.dev.vars.example $(SERVER)/.dev.vars; \
		echo "created $(SERVER)/.dev.vars from the example"; \
	fi

dev:
	@echo "API  http://127.0.0.1:8787"
	@echo "web  http://localhost:5173"
	@trap 'kill 0' INT TERM; \
	node scripts/dev-server.mjs & \
	( cd $(WEB) && npm run dev ) & \
	wait

dev-server:
	node scripts/dev-server.mjs

dev-web:
	cd $(WEB) && npm run dev

migrate:
	cd $(SERVER) && npm run migrate

seed:
	node scripts/seed.mjs

test:
	cd $(SERVER) && npm test

typecheck:
	cd $(SERVER) && npm run typecheck
	cd $(WEB) && npm run typecheck

check: typecheck test

build:
	cd $(WEB) && npm run build

clean:
	rm -rf $(SERVER)/.wrangler $(WEB)/build $(WEB)/.react-router

reset: clean
	rm -f $(SERVER)/local.db $(SERVER)/local.db-shm $(SERVER)/local.db-wal
