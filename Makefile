.PHONY: build buildWin run dev ui-dev install-dev routeComments

build:
	cd frontend && npm run build
	cd backend && go build -v ./cmd/api

buildWin:
	cd frontend && npm run build
	cd backend && GOOS=windows GOARCH=amd64 go build -v ./cmd/api

run:
	cd backend && go run ./cmd/api

ui-dev:
	cd frontend && npm run dev

install-dev:
	cd frontend && npm install

routeComments:
	cd backend && go run ./cmd/route_comments

# Backend + Vite UI in one terminal (first time: make install-dev)
dev:
	npm run dev

.DEFAULT_GOAL := dev
