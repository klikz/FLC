import { execSync, spawn } from "child_process"
import path from "path"
import readline from "readline"
import { fileURLToPath } from "url"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const backendDir = path.join(root, "backend")
const frontendDir = path.join(root, "frontend")
const isWin = process.platform === "win32"
const API_PORT = process.env.API_PORT || "8080"

let backendProcess = null
let frontendProcess = null
let backendRestarting = false
let shuttingDown = false

function log(tag, message) {
  process.stdout.write(`[${tag}] ${message}\n`)
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function pipeOutput(child, tag) {
  const write = (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line.length > 0) {
        log(tag, line)
      }
    }
  }

  child.stdout?.on("data", write)
  child.stderr?.on("data", write)
}

function killProcessTree(child) {
  if (!child?.pid) {
    return Promise.resolve()
  }

  return new Promise((resolve) => {
    if (isWin) {
      const killer = spawn("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
        stdio: "ignore",
        windowsHide: true,
      })
      killer.on("exit", () => resolve())
      killer.on("error", () => resolve())
      setTimeout(resolve, 3000)
      return
    }

    let settled = false
    const done = () => {
      if (settled) {
        return
      }
      settled = true
      resolve()
    }

    child.once("exit", done)
    child.kill("SIGTERM")
    setTimeout(() => {
      try {
        child.kill("SIGKILL")
      } catch {
        // already stopped
      }
      done()
    }, 3000)
  })
}

function killApiPortListeners() {
  if (!isWin) {
    return
  }

  try {
    const output = execSync(`netstat -ano | findstr :${API_PORT}`, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })

    const pids = new Set()
    for (const line of output.split(/\r?\n/)) {
      if (!line.includes("LISTENING")) {
        continue
      }
      const parts = line.trim().split(/\s+/)
      const pid = parts[parts.length - 1]
      if (pid && /^\d+$/.test(pid) && pid !== "0") {
        pids.add(pid)
      }
    }

    for (const pid of pids) {
      try {
        execSync(`taskkill /PID ${pid} /T /F`, { stdio: "ignore" })
      } catch {
        // process already gone
      }
    }
  } catch {
    // nothing listening
  }
}

function startBackend() {
  backendProcess = spawn("go", ["run", "./cmd/api"], {
    cwd: backendDir,
    stdio: ["ignore", "pipe", "pipe"],
    env: process.env,
    windowsHide: true,
  })

  pipeOutput(backendProcess, "api")

  backendProcess.on("exit", (code, signal) => {
    if (shuttingDown || backendRestarting) {
      return
    }
    if (signal) {
      log("api", `stopped (${signal})`)
      return
    }
    if (code !== 0 && code !== null) {
      log("api", `exited with code ${code}`)
    }
  })
}

function startFrontend() {
  if (isWin) {
    frontendProcess = spawn("npm run dev", {
      cwd: frontendDir,
      shell: true,
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
      windowsHide: true,
    })
  } else {
    frontendProcess = spawn("npm", ["run", "dev"], {
      cwd: frontendDir,
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
    })
  }

  pipeOutput(frontendProcess, "ui")

  frontendProcess.on("exit", (code) => {
    if (!shuttingDown && code !== 0 && code !== null) {
      log("ui", `exited with code ${code}`)
    }
  })
}

async function stopBackend() {
  if (backendProcess) {
    await killProcessTree(backendProcess)
    backendProcess = null
  }
  killApiPortListeners()
  await sleep(400)
}

async function restartBackend() {
  if (shuttingDown || backendRestarting) {
    return
  }

  backendRestarting = true
  log("dev", "Restarting backend...")

  try {
    await stopBackend()
    if (!shuttingDown) {
      startBackend()
      log("dev", "Backend restarted (R — restart again)")
    }
  } finally {
    backendRestarting = false
  }
}

async function shutdown() {
  if (shuttingDown) {
    return
  }
  shuttingDown = true
  log("dev", "Stopping...")
  await stopBackend()
  if (frontendProcess) {
    await killProcessTree(frontendProcess)
    frontendProcess = null
  }
  process.exit(0)
}

function bindRestartHotkey() {
  if (!process.stdin.isTTY) {
    log("dev", "TTY yo'q — R bilan restart ishlamaydi")
    return
  }

  readline.emitKeypressEvents(process.stdin)
  process.stdin.setRawMode(true)

  process.stdin.on("keypress", (_str, key) => {
    if (!key) {
      return
    }
    if (key.ctrl && key.name === "c") {
      void shutdown()
      return
    }
    if (key.name === "r") {
      void restartBackend()
    }
  })
}

log("dev", "Starting backend + frontend...")
log("dev", "R — backend qayta ishga tushirish, Ctrl+C — to'xtatish")

startBackend()
startFrontend()
bindRestartHotkey()

process.on("SIGINT", () => void shutdown())
process.on("SIGTERM", () => void shutdown())
