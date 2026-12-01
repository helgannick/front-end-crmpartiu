// Texto da caixa de consentimento do cadastro público (LGPD).
// DEVE ser idêntico a CONSENT_TEXTS[version] no backend (src/services/consentService.js):
// o backend grava o texto da versão como prova do que a pessoa aceitou. Para mudar o texto,
// criar uma NOVA versão nos dois lados — nunca editar uma versão existente.
// v1 (2026-12-01): "Quero receber novidades, eventos e ofertas ... Posso cancelar quando quiser."
// v2 (2026-12-01): texto definido pelo dono (abaixo).
export const WHATSAPP_CONSENT = {
  version: "cadastro-2026-12-v2",
  text: "Aceito receber novidades, eventos e ofertas da Partiu Pra Boa pelo WhatsApp. Sei que posso cancelar o recebimento a qualquer momento.",
} as const;
