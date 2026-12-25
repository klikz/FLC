.PHONY: build buildWin run dev ui-dev install-dev routeComments push update

BUILD_DIR := build

ifeq ($(OS),Windows_NT)
MKDIR_BUILD = if not exist $(BUILD_DIR) mkdir $(BUILD_DIR)
BUILD_API = cd backend && go build -v -o ../$(BUILD_DIR)/api.exe ./cmd/api
BUILD_API_WIN = $(BUILD_API)
TIMESTAMP = $(shell powershell -NoProfile -Command "Get-Date -Format 'yyyy-MM-dd HH:mm:ss'")
else
MKDIR_BUILD = mkdir -p $(BUILD_DIR)
BUILD_API = cd backend && go build -v -o ../$(BUILD_DIR)/api ./cmd/api
BUILD_API_WIN = cd backend && GOOS=windows GOARCH=amd64 go build -v -o ../$(BUILD_DIR)/api.exe ./cmd/api
TIMESTAMP = $(shell date '+%Y-%m-%d %H:%M:%S')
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

# make push — barcha o'zgarishlarni avtomatik comment bilan commit qilib, GitHub ga yuboradi
push:
	git add -A
	git diff --cached --quiet || git commit -m "auto: update $(TIMESTAMP)"
	git push origin HEAD

# make update — GitHub dan PC ga so'nggi o'zgarishlarni oladi
update:
	git pull origin HEAD

# Backend + Vite UI in one terminal (first time: make install-dev)
dev:
	npm run dev

.DEFAULT_GOAL := dev
