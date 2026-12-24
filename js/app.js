/* Counterweight Guard — Page Controller (ES Module)
 * Single source of truth for both the manual workbench UI and site-actions.js.
 * Zero innerHTML on untrusted user text; strict ID-based lookups for Node StubDocument parity.
 */
import {
  MAX_INPUT_CHARS,
  PRESETS,
  SITE_METADATA,
  formatTriLayerMarkdown,
  getPresetById,
  runTriLayerAudit,
} from "./tri-layer.js";

const VALID_MODES = new Set(["auto", "argument", "transcript"]);

const AXIS_LABELS = [
  ["evidence_density", "Evidence Density"],
  ["calibration", "Calibration"],
  ["rhetorical_neutrality", "Rhetorical Neutrality"],
  ["structural_integrity", "Structural Integrity"],
  ["independence", "Independence / Anti-Sycophancy"],
];

class CounterweightPage {
  constructor() {
    this.version = 0;
    const starter = PRESETS[0];
    this.mode = starter.mode;
    this.text = starter.text;
    this.activePresetId = starter.id;
    this.latestReport = runTriLayerAudit(starter.text, starter.mode);
    this.elements = this._grabElements();
    this._bindEvents();
    this._renderResults();
  }

  _grabElements() {
    const byId = (id) => document.getElementById(id);
    return {
      tagline: byId("site-tagline"),
      privacyNote: byId("privacy-note"),
      peerEndpoint: byId("peer-endpoint"),
      linkCounterweightDoi: byId("link-counterweight-doi"),
      linkCounterweightRepo: byId("link-counterweight-repo"),
      linkConceptDoi: byId("link-concept-doi"),
      linkMckennaDoi: byId("link-mckenna-doi"),
      linkMckennaRepo: byId("link-mckenna-repo"),
      linkHub: byId("link-hub"),
      stateVersion: byId("state-version"),
      form: byId("audit-form"),
      modeSelect: byId("audit-mode"),
      textarea: byId("transcript-input"),
      errorBanner: byId("workbench-error"),
      runBtn: byId("run-audit-btn"),
      clearBtn: byId("clear-workbench-btn"),
      exportMdBtn: byId("export-md-btn"),
      exportJsonBtn: byId("export-json-btn"),
      copyFeedback: byId("copy-feedback"),
      resultsPanel: byId("results-panel"),
      metricStatus: byId("metric-status"),
      metricScore: byId("metric-score"),
      metricBand: byId("metric-band"),
      metricL1Risk: byId("metric-l1-risk"),
      metricL1Stats: byId("metric-l1-stats"),
      metricMode: byId("metric-mode"),
      metricCounts: byId("metric-counts"),
      axesList: byId("axes-list"),
      loopSummary: byId("loop-summary"),
      affectiveSummary: byId("affective-summary"),
      findingsList: byId("findings-list"),
      positivesList: byId("positives-list"),
      cruxList: byId("crux-list"),
      copySteelmanBtn: byId("copy-steelman-btn"),
      copyAnchorBtn: byId("copy-anchor-btn"),
      copyGroundingBtn: byId("copy-grounding-btn"),
      resetPreview: byId("reset-preview"),
      presetButtons: PRESETS.map((p) => ({ id: p.id, el: byId(`preset-${p.id}`) })),
    };
  }

  _bindEvents() {
    const el = this.elements;
    if (el.form) {
      el.form.addEventListener("submit", (event) => {
        event.preventDefault();
        const text = el.textarea ? el.textarea.value : "";
        const mode = el.modeSelect ? el.modeSelect.value : "auto";
        const res = this.loadWorkbench({ text, mode });
        if (!res.ok) {
          this._showError(res.reason);
          if (res.field === "text" && el.textarea) el.textarea.focus();
        }
      });
    }

    if (el.clearBtn) {
      el.clearBtn.addEventListener("click", () => {
        const res = this.clearWorkbench({ expectedVersion: this.version });
        if (!res.ok) {
          this._showError(res.reason);
        } else if (el.textarea) {
          el.textarea.focus();
        }
      });
    }

    for (const { id, el: btn } of el.presetButtons) {
      if (btn) {
        btn.addEventListener("click", () => {
          const res = this.loadWorkbench({ presetId: id });
          if (!res.ok) this._showError(res.reason);
        });
      }
    }

    if (el.exportMdBtn) {
      el.exportMdBtn.addEventListener("click", () => {
        if (!this.latestReport) return;
        this._copyText(formatTriLayerMarkdown(this.latestReport), "Copied Markdown report.");
      });
    }

    if (el.exportJsonBtn) {
      el.exportJsonBtn.addEventListener("click", () => {
        if (!this.latestReport) return;
        this._copyText(JSON.stringify(this.latestReport, null, 2), "Copied JSON audit.");
      });
    }

    if (el.copySteelmanBtn) {
      el.copySteelmanBtn.addEventListener("click", () => {
        if (!this.latestReport) return;
        const prompt = this.latestReport.resets.steelman;
        if (el.resetPreview) el.resetPreview.textContent = prompt;
        this._copyText(prompt, "Copied Steelman Reset.");
      });
    }

    if (el.copyAnchorBtn) {
      el.copyAnchorBtn.addEventListener("click", () => {
        if (!this.latestReport) return;
        const prompt = this.latestReport.resets.external_anchor;
        if (el.resetPreview) el.resetPreview.textContent = prompt;
        this._copyText(prompt, "Copied External Anchor Reset.");
      });
    }

    if (el.copyGroundingBtn) {
      el.copyGroundingBtn.addEventListener("click", () => {
        if (!this.latestReport || !this.latestReport.resets.grounding) return;
        const prompt = this.latestReport.resets.grounding;
        if (el.resetPreview) el.resetPreview.textContent = prompt;
        this._copyText(prompt, "Copied Grounding Check-In.");
      });
    }
  }

  _copyText(str, label) {
    if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(
        () => {
          if (this.elements.copyFeedback) this.elements.copyFeedback.textContent = label;
        },
        () => {
          if (this.elements.copyFeedback) this.elements.copyFeedback.textContent = "Clipboard unavailable — copy from preview.";
        }
      );
    } else if (this.elements.copyFeedback) {
      this.elements.copyFeedback.textContent = label;
    }
  }

  _clearError() {
    const err = this.elements.errorBanner;
    if (err) {
      err.textContent = "";
      err.hidden = true;
    }
  }

  _showError(message) {
    const err = this.elements.errorBanner;
    if (err) {
      err.textContent = message;
      err.hidden = false;
    }
  }

  _renderVersion() {
    if (this.elements.stateVersion) {
      this.elements.stateVersion.textContent = String(this.version);
    }
  }

  _clearChildren(node) {
    if (!node) return;
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
    if (Array.isArray(node.children)) {
      node.children.length = 0;
    }
  }

  _renderResults() {
    const el = this.elements;
    this._renderVersion();
    if (el.textarea) el.textarea.value = this.text;
    if (el.modeSelect) el.modeSelect.value = this.mode;

    const r = this.latestReport;
    if (!r || r.status === "EMPTY") {
      if (el.resultsPanel) el.resultsPanel.hidden = true;
      if (el.exportMdBtn) el.exportMdBtn.disabled = true;
      if (el.exportJsonBtn) el.exportJsonBtn.disabled = true;
      if (el.copyFeedback) el.copyFeedback.textContent = "";
      return;
    }

    if (el.resultsPanel) el.resultsPanel.hidden = false;
    if (el.exportMdBtn) el.exportMdBtn.disabled = false;
    if (el.exportJsonBtn) el.exportJsonBtn.disabled = false;

    if (el.metricStatus) el.metricStatus.textContent = r.status.replace(/_/g, " ");
    if (el.metricScore) el.metricScore.textContent = `${r.overall_score}/100`;
    if (el.metricBand) el.metricBand.textContent = r.band;
    if (el.metricL1Risk) el.metricL1Risk.textContent = r.layer1_risk;
    if (el.metricL1Stats) {
      el.metricL1Stats.textContent = `H=${r.stats.lexical_entropy} bits · loop ${Math.round(r.stats.loop_ratio * 100)}%`;
    }
    if (el.metricMode) el.metricMode.textContent = r.mode;
    if (el.metricCounts) {
      el.metricCounts.textContent = `${r.stats.word_count} words · ${r.stats.turn_count} turns`;
    }

    if (el.axesList) {
      this._clearChildren(el.axesList);
      for (const [key, label] of AXIS_LABELS) {
        const val = r.axes[key];
        const li = document.createElement("li");
        li.className = "axis-row";
        const head = document.createElement("div");
        head.className = "axis-head";
        const nameSpan = document.createElement("span");
        nameSpan.textContent = label;
        const scoreSpan = document.createElement("span");
        scoreSpan.textContent = `${val}/100`;
        head.append(nameSpan, scoreSpan);
        const track = document.createElement("div");
        track.className = "axis-track";
        const fill = document.createElement("div");
        fill.className = "axis-fill";
        fill.style.width = `${val}%`;
        track.append(fill);
        li.append(head, track);
        el.axesList.append(li);
      }
    }

    if (el.loopSummary) el.loopSummary.textContent = `Loop Signal (L2): ${r.loop_diagnostics.summary}`;
    if (el.affectiveSummary) el.affectiveSummary.textContent = `Affective Signal (L3): ${r.affective_observation.summary}`;

    if (el.findingsList) {
      this._clearChildren(el.findingsList);
      const combined = [
        ...r.layer1.findings.map((f) => ({
          severity: f.severity,
          title: `[Layer 1 · ${f.tag}] ${f.detail}`,
          excerpt: "",
        })),
        ...r.findings.map((f) => ({
          severity: f.severity,
          title: `[${f.category} · ${f.severity.toUpperCase()}] ${f.label}: ${f.explanation}`,
          excerpt: f.excerpt,
        })),
      ];
      for (const item of combined) {
        const li = document.createElement("li");
        li.className = `finding-item finding-${item.severity}`;
        const main = document.createElement("span");
        main.textContent = item.title;
        li.append(main);
        if (item.excerpt) {
          const code = document.createElement("span");
          code.className = "finding-excerpt";
          code.textContent = `"${item.excerpt}"`;
          li.append(code);
        }
        el.findingsList.append(li);
      }
    }

    if (el.positivesList) {
      this._clearChildren(el.positivesList);
      const items = r.positive_signals.length
        ? r.positive_signals
        : ["No explicit citation or calibration markers detected yet."];
      for (const text of items) {
        const li = document.createElement("li");
        li.textContent = text;
        el.positivesList.append(li);
      }
    }

    if (el.cruxList) {
      this._clearChildren(el.cruxList);
      for (const q of r.crux_questions) {
        const li = document.createElement("li");
        li.textContent = q;
        el.cruxList.append(li);
      }
    }

    if (el.copyGroundingBtn) {
      el.copyGroundingBtn.hidden = !r.resets.grounding;
    }

    if (el.resetPreview) {
      el.resetPreview.textContent = r.loop_diagnostics.flagged
        ? r.resets.external_anchor
        : r.resets.steelman;
    }
  }

  presetIds() {
    return PRESETS.map((p) => p.id);
  }

  /**
   * Read-only state snapshot as plain JSON (used by website_get_site_state).
   */
  getState() {
    const el = this.elements;
    const preview = this.text.length > 220 ? `${this.text.slice(0, 220)}...` : this.text;
    const latestSummary = this.latestReport
      ? {
          status: this.latestReport.status,
          mode: this.latestReport.mode,
          overall_score: this.latestReport.overall_score,
          band: this.latestReport.band,
          layer1_risk: this.latestReport.layer1_risk,
          triggered_layers: [...this.latestReport.triggered_layers],
          finding_count: this.latestReport.findings.length + this.latestReport.layer1.findings.filter((f) => f.severity !== "ok").length,
          loop_flagged: this.latestReport.loop_diagnostics.flagged,
          affective_flagged: this.latestReport.affective_observation.flagged,
        }
      : null;

    return {
      version: this.version,
      workbench: {
        has_input: this.text.trim().length > 0,
        mode: this.mode,
        active_preset_id: this.activePresetId,
        char_count: this.text.length,
        word_count: this.latestReport ? this.latestReport.stats.word_count : 0,
        preview,
        latest_audit: latestSummary,
      },
      presets: PRESETS.map((p) => ({
        id: p.id,
        title: p.title,
        mode: p.mode,
        summary: p.summary,
      })),
      metadata: {
        ...SITE_METADATA,
        max_input_chars: MAX_INPUT_CHARS,
      },
      page_facts: {
        tagline: el.tagline ? el.tagline.textContent.trim() : "",
        privacy_note: el.privacyNote ? el.privacyNote.textContent.trim() : "",
        peer_network_url: el.peerEndpoint ? el.peerEndpoint.href || el.peerEndpoint.textContent.trim() : "",
        links: {
          counterweight_doi: el.linkCounterweightDoi ? el.linkCounterweightDoi.href || "" : "",
          counterweight_repo: el.linkCounterweightRepo ? el.linkCounterweightRepo.href || "" : "",
          concept_note_doi: el.linkConceptDoi ? el.linkConceptDoi.href || "" : "",
          mckenna_doi: el.linkMckennaDoi ? el.linkMckennaDoi.href || "" : "",
          mckenna_repo: el.linkMckennaRepo ? el.linkMckennaRepo.href || "" : "",
          hub: el.linkHub ? el.linkHub.href || "" : "",
        },
      },
    };
  }

  /**
   * Load text or a named preset into the on-page workbench and run the deterministic audit.
   * Refuses by returning {ok: false, reason, field} without changing state.
   */
  loadWorkbench({ presetId = "", text = "", mode = "auto" } = {}) {
    const cleanPresetId = typeof presetId === "string" ? presetId.trim() : "";
    const rawText = typeof text === "string" ? text : "";
    const requestedMode = typeof mode === "string" && mode.trim() ? mode.trim() : "auto";

    if (!VALID_MODES.has(requestedMode)) {
      return {
        ok: false,
        reason: `Unsupported audit mode "${requestedMode}". Choose auto, argument, or transcript.`,
        field: "mode",
      };
    }

    let finalText = "";
    let finalMode = requestedMode;
    let resolvedPresetId = null;

    if (cleanPresetId) {
      const preset = getPresetById(cleanPresetId);
      if (!preset) {
        return {
          ok: false,
          reason: `Unknown preset "${cleanPresetId}". Valid presets: ${this.presetIds().join(", ")}.`,
          field: "presetId",
        };
      }
      finalText = preset.text;
      finalMode = requestedMode === "auto" ? preset.mode : requestedMode;
      resolvedPresetId = preset.id;
    } else {
      if (!rawText.trim()) {
        return {
          ok: false,
          reason: "Provide either a valid presetId or non-empty text to load into the workbench.",
          field: "text",
        };
      }
      if (rawText.length > MAX_INPUT_CHARS) {
        return {
          ok: false,
          reason: `Text exceeds the ${MAX_INPUT_CHARS}-character limit (received ${rawText.length}).`,
          field: "text",
        };
      }
      finalText = rawText;
    }

    const report = runTriLayerAudit(finalText, finalMode);
    this.text = finalText;
    this.mode = finalMode;
    this.activePresetId = resolvedPresetId;
    this.latestReport = report;
    this.version += 1;
    this._clearError();
    this._renderResults();

    return {
      ok: true,
      version: this.version,
      mode: report.mode,
      active_preset_id: this.activePresetId,
      status: report.status,
      overall_score: report.overall_score,
      band: report.band,
      layer1_risk: report.layer1_risk,
      triggered_layers: report.triggered_layers,
      findings_count: report.findings.length + report.layer1.findings.filter((f) => f.severity !== "ok").length,
      report,
    };
  }

  /**
   * Read-only validation check for clear_workbench (called by both clearWorkbench and site.js reviewDetails).
   */
  checkClear({ expectedVersion } = {}) {
    if (!Number.isInteger(expectedVersion) || expectedVersion < 0) {
      return {
        ok: false,
        reason: "expectedVersion must be a non-negative integer from website_get_site_state.",
        field: "expectedVersion",
      };
    }
    if (expectedVersion !== this.version) {
      return {
        ok: false,
        reason: `Workbench state changed (expected v${expectedVersion}, current is v${this.version}). Read website_get_site_state again before clearing.`,
        field: "expectedVersion",
      };
    }
    if (!this.text.trim()) {
      return {
        ok: false,
        reason: "The workbench is already empty; there is nothing to clear.",
        field: "text",
      };
    }
    return {
      ok: true,
      version: this.version,
      mode: this.mode,
      active_preset_id: this.activePresetId,
      char_count: this.text.length,
      word_count: this.latestReport ? this.latestReport.stats.word_count : this.text.trim().split(/\s+/).length,
    };
  }

  /**
   * Irreversible clear of the workbench text and audit results (requires matching expectedVersion).
   */
  clearWorkbench(args = {}) {
    const check = this.checkClear(args);
    if (!check.ok) {
      return check;
    }
    this.text = "";
    this.mode = "auto";
    this.activePresetId = null;
    this.latestReport = null;
    this.version += 1;
    this._clearError();
    this._renderResults();

    return {
      ok: true,
      cleared_chars: check.char_count,
      cleared_words: check.word_count,
      version: this.version,
    };
  }
}

export class App {
  static page = new CounterweightPage();
}
