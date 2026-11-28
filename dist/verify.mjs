#!/usr/bin/env node
/**
 * PACT conformance action.
 *
 * Verifies a trail (or a directory of conformance vectors) with the reference
 * implementation from Balanov/pact. Exits 0 when everything is verified, 1 on
 * any rejection, 2 on a usage error.
 *
 * MIT. Zero runtime dependencies.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const OWN = { offer: "offer_digest", consent: "consent_digest", commit: "commit_digest", receipt: "receipt_digest" };

function canonical(value) {
  if (value === null || value === undefined) return "null";
  if (typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
  return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonical(value[k])).join(",") + "}";
}

function digest(value) {
  return "sha256:" + createHash("sha256").update(canonical(value), "utf8").digest("hex");
}

function sign(body, secret) {
  return "hmac-sha256:" + createHmac("sha256", secret).update(canonical(body), "utf8").digest("hex");
}

function stepBody(step) {
  const copy = { ...step };
  delete copy.prev_digest;
  const own = OWN[step.kind];
  if (own) delete copy[own];
  return copy;
}

function stepDigest(step) {
  return digest(stepBody(step));
}

function num(value) {
  return typeof value === "number" ? value : Number(value);
}

function offerTotal(offer) {
  return (offer.items || []).reduce((sum, item) => sum + num(item.unit_price) * num(item.qty), 0);
}

function verify(trail, policy, now) {
  const problems = [];
  const add = (code, detail) => problems.push(detail ? code + ": " + detail : code);
  const steps = Array.isArray(trail && trail.steps) ? trail.steps : [];
  if (steps.length === 0) {
    add("empty_trail");
    return { ok: false, problems, steps: 0 };
  }
  let prev = "";
  const byKind = {};
  const idempotency = new Set();
  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    const kind = step.kind;
    const computed = stepDigest(step);
    const own = OWN[kind];
    if (!own) add("unknown_step_kind", "step " + i);
    else if (step[own] !== computed) add("digest_mismatch", "step " + i + " (" + kind + ")");
    const link = step.prev_digest === null || step.prev_digest === undefined ? "" : step.prev_digest;
    if (link !== prev) add("chain_break", "step " + i + " (" + kind + ")");
    prev = computed;
    if (kind) byKind[kind] = step;
    if (kind === "commit" && policy.require_idempotency !== false) {
      const key = step.idempotency_key;
      if (!key) add("missing_idempotency_key", "step " + i);
      else if (idempotency.has(key)) add("idempotency_reuse", "step " + i);
      else idempotency.add(key);
    }
    if (kind === "offer" && step.expires_at) {
      if (Date.parse(step.expires_at) < now) add("offer_expired", "step " + i);
    }
  }
  const offer = byKind.offer;
  const consent = byKind.consent;
  const commit = byKind.commit;
  const receipt = byKind.receipt;
  if (commit) {
    if (!consent) add("missing_consent");
    else if (consent.offer_digest !== commit.offer_digest) add("consent_not_bound_to_offer");
  }
  if (receipt) {
    if (!commit) add("receipt_without_commit");
    else if (receipt.commit_digest !== commit.commit_digest) add("receipt_not_bound_to_commit");
    if (offer) {
      const total = offerTotal(offer);
      const settled = num(receipt.settled_amount);
      if (Math.abs(total - settled) > 0.005) add("amount_mismatch", total + " offered vs " + settled + " settled");
      if (offer.currency !== receipt.currency) add("currency_mismatch", offer.currency + " vs " + receipt.currency);
    }
  }
  if (consent && policy.consent_secret) {
    const body = { ...consent };
    delete body.consent_digest;
    delete body.prev_digest;
    delete body.signature;
    const expected = sign(body, policy.consent_secret);
    const a = Buffer.from(expected);
    const b = Buffer.from(String(consent.signature || ""));
    if (!(a.length === b.length && timingSafeEqual(a, b))) add("consent_signature_invalid");
  }
  if (offer) {
    if (policy.max_amount !== undefined && policy.max_amount !== null && offerTotal(offer) > num(policy.max_amount)) {
      add("policy_max_amount", "limit " + policy.max_amount);
    }
    if (policy.currency && offer.currency !== policy.currency) add("policy_currency", offer.currency);
    if (Array.isArray(policy.allowed_merchants) && policy.allowed_merchants.length > 0
        && !policy.allowed_merchants.includes(offer.merchant)) {
      add("policy_merchant_not_allowed", offer.merchant);
    }
  }
  for (const kind of policy.required_steps || []) {
    if (!byKind[kind]) add("policy_missing_step", kind);
  }
  return { ok: problems.length === 0, problems, steps: steps.length };
}

function main(argv) {
  const get = (name) => {
    const index = argv.indexOf("--" + name);
    if (index === -1) return null;
    const value = argv[index + 1];
    return value && !value.startsWith("--") ? value : "";
  };
  const trailPath = get("trail");
  const policyPath = get("policy");
  const vectorsDir = get("vectors");
  const now = Date.now();
  let policy = {};
  if (policyPath) {
    try {
      policy = JSON.parse(readFileSync(policyPath, "utf8"));
    } catch (error) {
      process.stderr.write("pact-conformance: policy: " + error.message + "\n");
      return 2;
    }
  }
  if (vectorsDir) {
    let failed = 0;
    let total = 0;
    for (const name of readdirSync(vectorsDir).filter((f) => f.endsWith(".json"))) {
      const vector = JSON.parse(readFileSync(join(vectorsDir, name), "utf8"));
      total += 1;
      const verdict = verify(vector.trail, vector.policy || {}, now);
      const wantValid = vector.expect === "valid";
      if (verdict.ok !== wantValid) {
        failed += 1;
        process.stdout.write("FAIL " + name + ": " + verdict.problems.join(", ") + "\n");
      } else {
        process.stdout.write("ok   " + name + "\n");
      }
    }
    process.stdout.write(total + " vectors, " + failed + " failed\n");
    return failed === 0 ? 0 : 1;
  }
  if (!trailPath) {
    process.stderr.write("pact-conformance: --trail <file> or --vectors <dir> is required\n");
    return 2;
  }
  if (!existsSync(trailPath)) {
    process.stderr.write("pact-conformance: no such file: " + trailPath + "\n");
    return 2;
  }
  let trail;
  try {
    trail = JSON.parse(readFileSync(trailPath, "utf8"));
  } catch (error) {
    process.stderr.write("pact-conformance: trail: " + error.message + "\n");
    return 2;
  }
  const verdict = verify(trail, policy, now);
  if (verdict.ok) {
    process.stdout.write("VERIFIED (" + verdict.steps + " steps)\n");
    return 0;
  }
  process.stdout.write("REJECTED (" + verdict.steps + " steps)\n");
  for (const problem of verdict.problems) process.stdout.write("  - " + problem + "\n");
  return 1;
}

process.exitCode = main(process.argv.slice(2));
