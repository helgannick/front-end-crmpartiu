// Texto da caixa de consentimento do cadastro público (LGPD).
// DEVE ser idêntico a CONSENT_TEXTS[version] no backend (src/services/consentService.js):
// o backend grava o texto da versão como prova do que a pessoa aceitou. Para mudar o texto,
// criar uma NOVA versão nos dois lados — nunca editar uma versão existente.
export const WHATSAPP_CONSENT = {
  version: "cadastro-2026-12-v1",
  text: "Quero receber novidades, eventos e ofertas da Partiu Pra Boa pelo WhatsApp. Posso cancelar quando quiser.",
} as const;
