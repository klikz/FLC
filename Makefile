.PHONY: build buildWin run dev ui-dev install-dev routeComments

BUILD_DIR := build

ifeq ($(OS),Windows_NT)
MKDIR_BUILD = if not exist $(BUILD_DIR) mkdir $(BUILD_DIR)
BUILD_API = cd backend && go build -v -o ../$(BUILD_DIR)/api.exe ./cmd/api
BUILD_API_WIN = $(BUILD_API)
else
MKDIR_BUILD = mkdir -p $(BUILD_DIR)
BUILD_API = cd backend && go build -v -o ../$(BUILD_DIR)/api ./cmd/api
BUILD_API_WIN = cd backend && GOOS=windows GOARCH=amd64 go build -v -o ../$(BUILD_DIR)/api.exe ./cmd/api
endif

build:
	@$(MKDIR_BUILD)
	cd frontend && npm run build
	$(BUILD_API)

buildWin:
	@$(MKDIR_BUILD)
	cd frontend && npm run build
	$(BUILD_API_WIN)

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
