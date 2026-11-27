import { test } from "node:test";
import assert from "node:assert/strict";
import { findProvisionalEditorialMarkers } from "../lib/editorial/provisional-markers";
import { validateCanonicalForPublish } from "../lib/seo/publish-validation";
import { countSemanticOccurrences, normalizeSemanticText } from "../lib/seo/semantic-text";

test("semantic terms match whole words across accents, case and Wi-Fi spellings", () => {
  assert.equal(countSemanticOccurrences("Wi-Fi residencial; WIFI mesh e wi fi", "wifi"), 3);
  assert.equal(countSemanticOccurrences("planos para clientes", "plano"), 0);
  assert.equal(normalizeSemanticText("Internet de 1 MB/s"), "internet de 1 mb/s");
});

test("only explicit temporary editorial markers are detected", () => {
  assert.deepEqual(findProvisionalEditorialMarkers("Texto ALT. O prompt ajuda; o arquivo e a legenda permanecem."), []);
  assert.deepEqual(
    findProvisionalEditorialMarkers("[PROMPT DA CAPA] AQUI TEM IMAGEM DE RESPIRO [REMOVER APÓS INSERIR A IMAGEM]"),
    [
      { key: "cover_prompt", label: "[PROMPT DA CAPA]", count: 1 },
      { key: "remove_after_image", label: "[REMOVER APÓS INSERIR A IMAGEM]", count: 1 },
      { key: "breathing_image_marker", label: "AQUI TEM IMAGEM DE RESPIRO", count: 1 },
    ]
  );
});

test("canonical publication validation checks exact path, origin, query and fragment", () => {
  const expected = "/planos-de-internet/plano-residencial";
  const origin = "https://wificonecta.com.br";
  assert.equal(validateCanonicalForPublish(expected, expected, origin), null);
  assert.equal(validateCanonicalForPublish(`${origin}${expected}`, expected, origin), null);
  assert.match(validateCanonicalForPublish("/preview/plano-residencial", expected, origin) ?? "", /incompatível/);
  assert.match(validateCanonicalForPublish("https://preview.example.com" + expected, expected, origin) ?? "", /domínio canônico/);
  assert.match(validateCanonicalForPublish(expected + "?ref=preview", expected, origin) ?? "", /parâmetros/);
  assert.match(validateCanonicalForPublish(expected + "#intro", expected, origin) ?? "", /fragmento/);
});
