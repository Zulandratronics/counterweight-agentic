# Counterweight Guard — Open Agentic Web Epistemic Safety Node

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

**Live Open Agentic Website:** `https://counterweight.borednotbored.com/`  
**Public Peer Network URL:** `https://counterweight.borednotbored.com/counterweight_guard`

**Counterweight Guard** is a zero-server, zero-telemetry, MIT-licensed **Open Agentic Web (MVP Profile 0.3)** epistemic safety and drift auditor. It brings **Offline Context Isolation** to browser-native multi-agent systems by uniting two open-source deterministic engines into a single peer-callable trust node:

1. **Layer 1 — Token & Boundary Decoherence (`js/mckenna-scanner.js`):** New ES module browser/Node parity port of [McKenna Coherence Suite](https://github.com/Zulandratronics/mckenna-coherence-suite) (`doi:10.5281/zenodo.24412916`) detecting leaked chat-template delimiters (`<|im_start|>`, `[INST]`, `<<SYS>>`), intra-word multilingual BPE script fusion, unquoted prose syntax bleed, trigram loop calcification, self-query sinks, and lexical entropy—with fenced/inline code blocks and spaced bilingual prose excluded as negative controls.
2. **Layer 2 — Logical Sycophancy & Echo Loops (`js/counterweight-engine.js`):** 5-axis deterministic scoring (*Evidence Density*, *Calibration*, *Rhetorical Neutrality*, *Structural Integrity*, *Independence / Anti-Sycophancy*) plus recursive polling and multi-turn assistant echo detection from [Counterweight](https://github.com/Zulandratronics/counterweight) (`doi:10.5281/zenodo.24575503`).
3. **Layer 3 — Affective Saturation & Companion Drift (`js/counterweight-engine.js`):** Transparent observation of emoji density, theatrical stage directions, and grandiose relational mirroring paired with calm, non-commanding **Offline Context-Isolated Reset Prompts** (*Steelman Reset*, *External Anchor Reset* stripping redundant `Assistant:` turns, and *Plain-Language Grounding Check-In*).

---

## What Was Newly Built for the Open Agentic Web Challenge

Built during the Open Agentic Web Challenge submission period (building upon MIT-licensed Counterweight v1.1.0 and McKenna Coherence Suite):

- **Pure ES module JavaScript port of McKenna's Layer 1 `scanner.py`** (`js/mckenna-scanner.js`) with negative-control parity.
- **Unified Tri-Layer orchestrator & length-bounded peer engine** (`js/tri-layer.js`) combining Layer 1 + Layer 2 + Layer 3 diagnostics and stateless reset generation.
- **Full Open Agentic Web MVP Profile 0.3 bundle** (`agent-manifest.json`, `counterweight_guard.hocon`, `counterweight_guard.network.json`, `links.json`, `agent-mcp.json`, `.well-known/nsdeploy*.json`, `runtime/`, `site.js`, `site-actions.js`).
- **Public peer-callable action bridge (`bridge/bridge-actions.js`)** sharing four stateless read-only actions (`get_site_state`, `audit_transcript`, `scan_layer1_coherence`, `generate_reset_prompt`) with `callerOrigins: ["*"]` so any agentic website on the Open Agentic Web can audit its own conversations in the visitor's browser.
- **Zero-key visual workbench + BYOK/Otari/Ollama assistant** (`index.html`, `styles.css`, `js/app.js`) with automated unit and conformance test suites (`tests/`).

---

## Call Counterweight Guard From Your Agentic Website

Any Open Agentic Web site can invoke Counterweight Guard's read-only epistemic checks in the visitor's browser:

1. Add our network URL to your calling agent's `tools` and `link_labels` in your `.hocon`:
   ```hocon
   "link_labels": {
       "https://counterweight.borednotbored.com/counterweight_guard": "Counterweight Guard"
   }
   ```
2. Add `"https://counterweight.borednotbored.com"` to `allowed_peers` in your `agent-manifest.json`.
3. When your visitor approves the consent card, your browser runs `counterweight_auditor` with access to four stateless read-only bridge actions (`get_site_state`, `audit_transcript`, `scan_layer1_coherence`, `generate_reset_prompt`)—returning zero personal data and modifying nothing on either page.

---

## Privacy & Honest Limitations

- **Zero-Key Workbench & Peer Bridge:** Runs 100% locally in the visitor's browser with zero network requests and zero telemetry.
- **Optional AI Assistant (BYOK):** When you enter an API key (Otari, OpenRouter, OpenAI, Gemini, Anthropic, or local Ollama) in **AI model settings**, your chat messages and the tool results returned on this page are sent to the LLM provider you selected. After testing locally, select **Delete setup** under *Advanced settings (optional)* and close the tab.
- **Not a Fact-Checker or Clinical Tool:** Deterministic lexical heuristics cannot verify offline whether a cited URL/DOI supports a claim, cannot catch calmly phrased statistical fallacies in neutral prose, and are never a substitute for clinical or primary-source review.
- **Negative-Control Benchmark Provenance:** Evaluated offline across 14,920 outputs from 25 open-weight models (`arXiv:2609.16247`, 0.00% baseline false positives at neutral steering; 0.01% Layer 3 firing on distress completions) and 312 live GPU goal-drift ablation runs (`doi:10.5281/zenodo.25264325`).

---

## Local Development, Tests & Conformance Check

Requires **Node.js 22+**.

```bash
# 1. Run deterministic Tri-Layer + Open Agentic Web integration tests
node --test "tests/*.test.mjs"

# 2. Serve locally with CORS headers (using cognizant-ai-labs/agentic-web)
node <agentic-web>/skills/agentify-website/scripts/serve_site.mjs . --port 8080

# 3. Verify peer-caller bridge discovery
node <agentic-web>/skills/agentify-website/scripts/check_partner.mjs http://127.0.0.1:8080/counterweight_guard

# 4. Run Cognizant's official Stage-1 conformance check
node <agentic-web>/conformance/check_site.mjs http://127.0.0.1:8080/ --local-site
```

---

## Project Layout

- `index.html`, `styles.css`, `js/app.js` — Zero-key Tri-Layer visual workbench & page controller (`App.page`).
- `js/mckenna-scanner.js`, `js/counterweight-engine.js`, `js/tri-layer.js` — Pure ES module deterministic engines.
- `counterweight_guard.hocon`, `counterweight_guard.network.json` — Agent network source & generated bundle.
- `agent-manifest.json`, `links.json`, `agent-mcp.json`, `.well-known/` — MVP Profile 0.3 discovery metadata.
- `site.js`, `site-actions.js` — Assistant mount, custom `clear_workbench` confirmation dialog, and 6 local actions.
- `bridge/bridge-actions.js`, `bridge/action-bridge.html`, `bridge/agent-manifest.json` — Cross-origin peer bridge (`callerOrigins: ["*"]` for 4 stateless reads).
- `runtime/` — Unmodified browser runtime from `cognizant-ai-labs/agentic-web/skills/agentify-website/runtime/`.
- `_headers` — Static hosting CORS + `sandbox-worker.js` CSP rules for Cloudflare Pages / Netlify.
- `tests/` — Deterministic Tri-Layer parity tests + Open Agentic Web integration suite.

## License

MIT License — Copyright (c) 2026 Kenneth L. Dockery (Zulandratronics).
`runtime/` is Apache-2.0 licensed per Cognizant AI Lab (`runtime/LICENSE.txt`).
