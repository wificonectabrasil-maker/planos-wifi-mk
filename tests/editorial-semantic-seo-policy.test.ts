import { test } from "node:test";
import assert from "node:assert/strict";
import { isGenericAnchor, SILO_RULES } from "../lib/seo/siloRules";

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
