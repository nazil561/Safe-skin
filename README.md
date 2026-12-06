# Safe-skin

> Educational ingredient-label review for skincare products — a deterministic, privacy-first prototype.

[![CI](https://github.com/nazil561/Safe-skin/actions/workflows/ci.yml/badge.svg)](https://github.com/nazil561/Safe-skin/actions/workflows/ci.yml)
[![Live app](https://img.shields.io/badge/live-safeskin--five.vercel.app-blue)](https://safeskin-five.vercel.app)
[![Node](https://img.shields.io/badge/node-%E2%89%A522.18-brightgreen)](https://nodejs.org)

Safe-skin lets a user review a skincare ingredient panel against a shared, versioned ruleset and receive **canonical rule IDs, categories, approved wording, and source status** — either in the browser or via a server-side PDF report.

---

## ⚠️ Disclaimer

This is an **educational label-text review prototype**. It does **not**:

- diagnose any condition,
- verify product composition, or
- replace professional or clinical advice.

Always consult a qualified professional before making decisions based on a product label.

---

## Overview

Safe-skin is a three-step label flow (capture → match → result) backed by a **single deterministic matcher** shared between the client and the server. Matching logic is verified against a supplied Python reference implementation and can be bundled for offline demos.

The clinical ruleset (`rules_v2.3.json`) is a **byte-for-byte copy of the clinical lead's shared master** and is not edited independently by developers.

### Highlights

- 🔍 **Deterministic matching** — one implementation (`lib/matcher.ts`) used by both the UI and the API.
- 🔒 **Privacy-first by default** — images and OCR text never leave the browser; reports and history are opt-in.
- 📄 **Server-generated PDF reports** — no-store PDFs with matched findings, approved sources/status, and app/rules versions.
- 🧪 **Verified against a reference implementation** — plus smoke and end-to-end coverage.
- 📴 **Offline-capable matcher** — the shared matcher can be bundled for demo use without a server.

---

## Features

| Area | Description |
| --- | --- |
| Label flow | `/check` → `/check/prescribed` → `/check/result` |
| History | `/history` — opt-in, stored client-side |
| Skin profile | `/skin` |
| Evaluation | `/eval` — benchmark dashboard |
| OCR | Tesseract worker + English model fetched from jsDelivr on first use; the CDN receives **no** image or recognised text |
| Reports | Opt-in PDF download via `POST /api/report` |
| Health | `GET /api/health` for service and rules metadata |

---

## Tech stack

- **Runtime:** Node.js **22.18+** (checkpoint tested on Node 24) with npm
- **Framework:** Next.js (App/API routes) — deployed on Vercel
- **Matching:** TypeScript (`lib/matcher.ts`), verified against a Python reference
- **OCR:** Tesseract.js (worker + English model via jsDelivr)
- **Persistence:** none server-side — no database, no photo-upload endpoint, no cloud image storage

---

## Getting started

### Prerequisites

- Node.js **22.18+**
- npm

### Install & run

```sh
npm ci
npm run dev
