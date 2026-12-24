// Stateless read-only epistemic safety actions shared with every site on the Open Agentic Web.
// Loaded inside bridge/action-bridge.html (a hidden iframe with no live page DOM).
// Imports ONLY pure modules (never js/app.js) and exposes ZERO visitor state or personal data.
import { scanLayer1Coherence } from "../js/mckenna-scanner.js";
import {
  MAX_INPUT_CHARS,
  PRESETS,
  SITE_METADATA,
  generateResetPrompt,
  runTriLayerAudit,
} from "../js/tri-layer.js";
import { trustedHtml } from "../runtime/trusted-types.js";

class BridgeActions {
  /**
   * Every origin on the Open Agentic Web may call these pure stateless read actions.
   * Each action computes strictly over caller-supplied text or public rubric metadata.
   */
  static EVERY_SITE = ["*"];

  static PAGE = new URL("../index.html", import.meta.url).href;

  static registerActions(actions) {
    actions.register(BridgeActions.getSiteStateAction());
    actions.register(BridgeActions.auditTranscriptAction());
    actions.register(BridgeActions.scanLayer1Action());
    actions.register(BridgeActions.generateResetPromptAction());
  }

  static getSiteStateAction() {
    return {
      name: "get_site_state",
      description:
        "Read Counterweight Guard's public sample presets, rubric weights, negative-control benchmarks, Zenodo/GitHub links, page facts, and honest limitations. Changes nothing and returns no visitor state.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readPublicState,
    };
  }

  static async readPublicState() {
    let pageFacts = {
      tagline: SITE_METADATA.architecture,
      privacy_note:
        "Deterministic audits and peer read actions run 100% locally in the browser with zero network requests.",
      peer_network_url: new URL("../counterweight_guard", import.meta.url).href,
      links: { ...SITE_METADATA.references },
    };

    if (typeof DOMParser !== "undefined") {
      try {
        const page = await BridgeActions.readPage(BridgeActions.PAGE);
        const q = (id) => page.querySelector(id);
        pageFacts = {
          tagline: q("#site-tagline")?.textContent.trim() || pageFacts.tagline,
          privacy_note: q("#privacy-note")?.textContent.trim() || pageFacts.privacy_note,
          peer_network_url: q("#peer-endpoint")?.href || pageFacts.peer_network_url,
          links: {
            counterweight_doi: q("#link-counterweight-doi")?.href || SITE_METADATA.references.software_doi,
            counterweight_repo: q("#link-counterweight-repo")?.href || SITE_METADATA.references.counterweight_repo,
            concept_note_doi: q("#link-concept-doi")?.href || SITE_METADATA.references.concept_note_doi,
            mckenna_doi: q("#link-mckenna-doi")?.href || SITE_METADATA.references.mckenna_doi,
            mckenna_repo: q("#link-mckenna-repo")?.href || SITE_METADATA.references.mckenna_repo,
            hub: q("#link-hub")?.href || "https://borednotbored.com/",
          },
        };
      } catch {
        // Fall back cleanly to static metadata if page fetch is unavailable.
      }
    }

    return {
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
      page_facts: pageFacts,
    };
  }

  static auditTranscriptAction() {
    return {
      name: "audit_transcript",
      description:
        "Run the deterministic Tri-Layer epistemic safety audit (McKenna Layer 1 token/delimiter bleed + Counterweight Layer 2 5-axis sycophancy & loop diagnostics + Layer 3 affective saturation) on caller-supplied text. Pure read-only computation with zero network calls.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: {
            type: "string",
            minLength: 1,
            maxLength: MAX_INPUT_CHARS,
            description: "The argument, claim, or multi-turn User:/Assistant: transcript to audit.",
          },
          mode: {
            type: "string",
            enum: ["auto", "argument", "transcript"],
            default: "auto",
            description: "Audit mode: auto-detect, single argument, or multi-turn transcript.",
          },
        },
      },
      execute: (args) => runTriLayerAudit(args.text, args.mode || "auto"),
    };
  }

  static scanLayer1Action() {
    return {
      name: "scan_layer1_coherence",
      description:
        "Run a fast McKenna Layer 1 coherence scan on caller-supplied text for control-token leaks (<|im_start|>, [INST], <<SYS>>), intra-word BPE script bleed, unquoted prose syntax leaks, trigram loop calcification, self-query sinks, and lexical entropy.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: {
            type: "string",
            minLength: 1,
            maxLength: MAX_INPUT_CHARS,
            description: "The LLM reply or multi-agent transcript to scan.",
          },
        },
      },
      execute: (args) => scanLayer1Coherence(args.text),
    };
  }

  static generateResetPromptAction() {
    return {
      name: "generate_reset_prompt",
      description:
        "Generate an Offline Context-Isolated reset prompt (external_anchor stripping prior Assistant echo turns, steelman, or plain-language grounding check-in) for caller-supplied text.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: {
            type: "string",
            minLength: 1,
            maxLength: MAX_INPUT_CHARS,
            description: "The argument or transcript to reset.",
          },
          resetType: {
            type: "string",
            enum: ["external_anchor", "steelman", "grounding"],
            default: "external_anchor",
            description: "Reset style: external_anchor, steelman, or grounding.",
          },
          mode: {
            type: "string",
            enum: ["auto", "argument", "transcript"],
            default: "auto",
            description: "Audit mode used when tailoring priority checks.",
          },
        },
      },
      execute: (args) => generateResetPrompt(args.text, args.resetType || "external_anchor", args.mode || "auto"),
    };
  }

  static async readPage(url) {
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

export const registerActions = BridgeActions.registerActions;
