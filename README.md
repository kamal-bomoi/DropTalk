<div align="center">

# DropTalk

**Voice rooms you can drop into. No account, no setup — share a link and talk.**

[▶ Watch the demo](https://github.com/user-attachments/assets/619009ca-e6c5-487a-a06b-9d93813e001f)

[![Node.js](https://img.shields.io/badge/node-%E2%89%A522.12-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![Yarn](https://img.shields.io/badge/yarn-4.18.0-2C8EBB?logo=yarn&logoColor=white)](https://yarnpkg.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)

</div>

---

## Table of Contents

- [DropTalk](#droptalk)
  - [Table of Contents](#table-of-contents)
  - [Overview](#overview)
  - [Features](#features)
  - [Tech Stack](#tech-stack)
  - [Prerequisites](#prerequisites)
  - [Getting Started](#getting-started)
    - [1. Clone the Repository](#1-clone-the-repository)
    - [2. Enable Corepack](#2-enable-corepack)
    - [Option 1: Local Development](#option-1-local-development)
      - [Install Dependencies](#install-dependencies)
      - [Configure Environment Variables (Optional)](#configure-environment-variables-optional)
      - [Start the Applications](#start-the-applications)
    - [Option 2: Dockerized Server](#option-2-dockerized-server)
      - [Run the Server with Docker](#run-the-server-with-docker)
      - [Run the Web App Locally](#run-the-web-app-locally)

## Overview

DropTalk is a real-time audio chat app. It ships as two apps:

| App           | Description      |
| ------------- | ---------------- |
| `apps/server` | Express server   |
| `apps/web`    | Next.js frontend |

<details>
<summary>Repository structure</summary>

```text
DropTalk/
├── apps/
│   ├── server/    # Express + Socket.IO + mediasoup
│   └── web/       # Next.js frontend
└── packages/
    └── types/     # Shared TypeScript types
```

</details>

## Features

- Create and join audio chat rooms
- Live text chat within each room
- @mentions to get someone's attention
- Whisper private messages to other participants
- Mute/unmute your own microphone
- Ability to mute other participants' microphones

## Tech Stack

| Server                                              | Frontend                                                          |
| --------------------------------------------------- | ----------------------------------------------------------------- |
| [Express](https://github.com/expressjs/express)     | [React](https://github.com/facebook/react)                        |
| [Socket.io](https://github.com/socketio/socket.io)  | [Next.js](https://github.com/vercel/next.js)                      |
| [MediaSoup](https://github.com/versatica/mediasoup) | [Mantine](https://github.com/mantinedev/mantine)                  |
|                                                     | [Socket.io-client](https://github.com/socketio/socket.io)         |
|                                                     | [MediaSoup Client](https://github.com/versatica/mediasoup-client) |
|                                                     | [Zustand](https://github.com/pmndrs/zustand)                      |
|                                                     | [React Query](https://github.com/TanStack/query)                  |

## Prerequisites

- Node.js `22.12` or newer.
- Yarn (enabled through Corepack).
  - Corepack ships with Node.js `24` and earlier. On Node.js `25` or newer, install it first with `npm install -g corepack`. Some distributions (e.g., Homebrew's `node`) omit it too.
- Follow [mediasoup installation steps](https://mediasoup.org/documentation/v3/mediasoup/installation/) for required dependencies (e.g., Python).
- Docker (optional for server).

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/kamal-bomoi/DropTalk.git
cd DropTalk
```

### 2. Enable Corepack

Corepack ships with Node.js `24` and earlier. On Node.js `25` or newer (or distributions that omit it), install it first:

```bash
npm install -g corepack
```

Then enable it:

```bash
corepack enable
```

`corepack enable` writes shims into the Node.js install directory, so it may require an elevated shell (Administrator on Windows, `sudo` on macOS/Linux).

On Windows the default directory is `C:/Program Files/nodejs`, and a non-elevated shell fails with `EPERM`. Either open an elevated terminal, or install the shims into a user-writable directory and add it to your `PATH`:

```bash
mkdir -p "$HOME/.local/bin"
corepack enable --install-directory "$HOME/.local/bin"
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.bashrc
```

### Option 1: Local Development

#### Install Dependencies

```bash
yarn install
```

#### Configure Environment Variables (Optional)

Defaults work out of the box; override them as needed.

**Server**

| Variable             | Default                 |
| -------------------- | ----------------------- |
| `NODE_ENV`           | `development`           |
| `PORT`               | `2300`                  |
| `WEB_URL`            | `http://localhost:3000` |
| `LISTEN_IP`          | `0.0.0.0`               |
| `ANNOUNCED_IP`       | `127.0.0.1`             |
| `MEDIASOUP_MIN_PORT` | `2000`                  |
| `MEDIASOUP_MAX_PORT` | `2020`                  |

**Web**

| Variable              | Default                 |
| --------------------- | ----------------------- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:2300` |

#### Start the Applications

```bash
yarn dev
```

- Server runs on `http://localhost:2300`.
- Web runs on `http://localhost:3000`.

### Option 2: Dockerized Server

#### Run the Server with Docker

Run the `run.sh` script to start the server (port `2300` by default and on production mode):

```bash
bash run.sh
```

You can also use the provided `docker-compose.yaml` file to run the server. Simply execute:

```bash
docker compose up -d
```

#### Run the Web App Locally

Install dependencies for the web app only:

```bash
yarn workspaces focus web
```

Start the web app:

```bash
yarn workspace web dev

# or

yarn workspace web build
yarn workspace web start # to run the production build
```

The web app will run on `http://localhost:3000`.
