"use client";
// Confirmação do cadastro público (visual Hybrid, 2026-12-01). Texto e link dos grupos mantidos.
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle } from "lucide-react";

const WHATSAPP_URL = "https://links.partiupraboa.com/PartiuGrupos";

interface Props { show: boolean; onClose: () => void; }

export function SuccessModal({ show, onClose }: Props) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div key="backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-navy-950/60 backdrop-blur-sm" onClick={onClose} aria-hidden />
          <motion.div key="modal" initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }} transition={{ type: "spring", stiffness: 220, damping: 18 }}
            className="relative z-50 w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
            role="dialog" aria-modal="true" aria-labelledby="success-title">
            <div className="flex flex-col items-center bg-gradient-to-br from-navy-900 to-navy-700 px-6 pb-6 pt-8 text-white">
              <Image src="/Logo-Partiu-Pra-Boa-foguete.svg" alt="Partiu Pra Boa" width={80} height={80} priority
                className="rounded-full bg-white/10 p-1" />
              <h3 id="success-title" className="mt-4 text-xl font-bold">🎉 Cadastro realizado</h3>
            </div>
            <div className="flex flex-col items-center gap-4 p-6">
              <p className="text-center text-sm leading-relaxed text-slate-600">
                ✨ Obrigado por se cadastrar, assim você nos ajuda a saber quem está nos nossos grupos, diminuindo a chance de golpe!
              </p>
              <a href={WHATSAPP_URL} target="_blank" rel="noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-4 text-lg font-bold text-white shadow-lg transition hover:bg-[#1ebe5d]">
                <MessageCircle size={20} /> Faça parte dos nossos grupos
              </a>
              <button className="text-sm font-medium text-slate-500 underline-offset-4 hover:text-slate-800 hover:underline" onClick={onClose}>
                Fechar
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
