import assert from "node:assert/strict";
import sitemap from "../app/sitemap";
import { TEMPLATES } from "../data/templates";
import { landingCatalog } from "../lib/browse/landing";
import { searchCatalog } from "../lib/browse/search";
import { curatedTemplateDefinition } from "../lib/templates/adapters";
import { compileTemplate } from "../lib/templates/compiler";
import type { TemplateAnswers } from "../lib/templates/model";

const paths = new Set(sitemap().map(page => new URL(page.url).pathname));
for (const { href, title } of landingCatalog) {
  assert.ok(paths.has(href), `Missing from sitemap: ${href}`);
  assert.equal(searchCatalog(landingCatalog, title)[0]?.href, href, title);
}

const requests = {
  "plan my meals": "/templates/weekly-meal-planner",
  "vegetarian dinners": "/prompts/weeknight-meal-plan",
  "help me write a cover letter": "/templates/tailored-cover-letter",
  "cover leter": "/templates/tailored-cover-letter",
  "website review": "/workflows/website-ux-improvement",
  "UX audit": "/workflows/website-ux-improvement",
};
for (const [query, href] of Object.entries(requests)) {
  assert.equal(searchCatalog(landingCatalog, query)[0]?.href, href, query);
}
assert.equal(searchCatalog(landingCatalog, "cover leter submarine").length, 0);

// Exercise sparse fills independently of authored defaults. Vary presence of
// each optional answer, using one representative value per choice field.
let variants = 0;
for (const template of TEMPLATES) {
  const definition = curatedTemplateDefinition(template);
  const required: TemplateAnswers = {};
  const optional: TemplateAnswers = {};
  for (const field of template.fields) {
    const answers = field.required ? required : optional;
    answers[field.id] = "options" in field ? field.options[0] : `test-${field.id}`;
  }
  for (const toggle of template.checkboxes) optional[toggle.id] = true;
  for (const id of Object.keys(required)) {
    const missing = compileTemplate(definition, { ...required, [id]: "" });
    assert.equal(missing.actions.can_copy, false, `${template.id} without ${id}`);
  }
  const options = Object.entries(optional);
  for (let mask = 0; mask < 2 ** options.length; mask++) {
    const answers = { ...required };
    options.forEach(([id, value], i) => {
      if (mask & (1 << i)) answers[id] = value;
    });
    const output = compileTemplate(definition, answers);
    const label = `${template.id} combination ${mask}`;
    assert.ok(output.actions.can_copy && output.actions.can_open_provider, label);
    assert.match(output.text, /^# Task\n(?:Plan|Write|Create|Draft|Build) /, label);
    assert.doesNotMatch(output.text, /\[[A-Z_ ]+\]/, label);
    for (const value of Object.values(answers)) {
      if (typeof value === "string") assert.ok(output.text.includes(value), label);
    }
    for (const toggle of template.checkboxes) {
      assert.equal(output.text.includes(toggle.injected_text), Boolean(answers[toggle.id]), label);
    }
    variants++;
  }
  if (template.id === "meal-planner") {
    const meal = compileTemplate(definition, { ...required, time: "45+ min" });
    assert.match(meal.text, /Weeknight cooking time: 45\+ min/);
  }
}
console.log(`Verified ${landingCatalog.length} catalog titles and URLs, ${Object.keys(requests).length} search requests and ${variants} Template fills.`);
