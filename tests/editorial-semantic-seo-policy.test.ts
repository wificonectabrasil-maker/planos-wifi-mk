import { test } from "node:test";
import assert from "node:assert/strict";
import { isGenericAnchor, SILO_RULES, validateSiloStructure } from "../lib/seo/siloRules";
import { EDITORIAL_ARTICLES, buildExpectedLinkAudit, findEditorialArticlePlan } from "../lib/editorial/content-plan";

test("generic anchor detection checks generic text without rejecting useful phrases", () => {
  assert.equal(isGenericAnchor("Clique aqui!"), true);
  assert.equal(isGenericAnchor("Saiba mais"), true);
  assert.equal(isGenericAnchor("Clique aqui para consultar os preços da harmonização"), false);
  assert.equal(isGenericAnchor("como funciona a avaliação clínica"), false);
});

test("silo link roles are recommendations, not mandatory coverage or quotas", () => {
  assert.equal(SILO_RULES.linking.supportToPillar.mandatory, false);
  assert.equal(SILO_RULES.linking.supportToPillar.max, null);
  assert.equal(SILO_RULES.linking.pillarToSupports.mandatory, false);
  assert.equal(SILO_RULES.linking.pillarToSupports.coverage, null);
  assert.equal(SILO_RULES.linking.totalInternal.post.max, null);
  assert.equal(SILO_RULES.linking.totalExternal.max, null);
});

test("silo structure does not enforce arbitrary pillar or support counts", () => {
  assert.equal(SILO_RULES.kgr.support.minWords, 0);
  assert.equal(SILO_RULES.positioning.pillar.locked, false);
  assert.deepEqual(validateSiloStructure({ pillars: 0, supports: 0, aux: 14 }), []);
});

test("editorial link audit resolves a renamed destination by its actual title and keyword", () => {
  const source = EDITORIAL_ARTICLES.find((article) => article.expectedLinks.length > 0);
  assert.ok(source);
  const expected = source.expectedLinks[0];
  const target = findEditorialArticlePlan({ slug: expected.targetSlug });
  assert.ok(target);
  const audit = buildExpectedLinkAudit(source, [{
    href: `/${target.siloSlug}/new-live-slug`,
    type: "internal",
    targetSlug: "new-live-slug",
    targetTitle: target.title,
    targetKeyword: target.primaryKeyword,
  }]);
  assert.ok(audit);
  assert.equal(audit.present.some((item) => item.targetSlug === expected.targetSlug), true);
  assert.equal(audit.missing.some((item) => item.targetSlug === expected.targetSlug), false);
});
