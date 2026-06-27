/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { motion, AnimatePresence } from 'motion/react';
import { Trash2, Copy, Mic, Download, ChevronDown, CheckCircle2, Loader2, Globe } from 'lucide-react';
import { DB_SUBTEMAS, DURATION_WORD_MAP, NicheKey, DurationKey, HOOK_PARTS, langMap } from './constants';
import { pcmToWav } from './utils/audio';

type Language = typeof langMap[number]['code'];
type Tone = 'suave' | 'firme' | 'profundo' | 'emocional' | 'calmo' | 'autoritário' | 'entusiasmado';
type Style = 'confronto' | 'inspiracional';

const LANGUAGES = langMap;

const NICHE_EMOJIS: Record<NicheKey, string> = {
  'Motivação': '💪',
  'Pastor': '👑',
  'Pregador': '⚡',
  'Bíblia': '📖',
  'Oração': '🙏',
  'Festa': '🎉',
  'Estilo do Texto': '📝',
  'Personalidade da IA': '🤖'
};

type Voice = 'Achernar' | 'Achird' | 'Algenib' | 'Algieba' | 'Alnilam' | 'Charon' | 'Enceladus' | 'Fenrir' | 'Iapetus' | 'Orus' | 'Puck' | 'Schedar' | 'Umbriel' | 'Zephyr';

const MALE_VOICES: { id: Voice, label: string, desc: string }[] = [
  { id: 'Algenib', label: 'Algenib', desc: 'Gravelly, Lower pitch' },
  { id: 'Algieba', label: 'Algieba', desc: 'Smooth, Lower pitch' },
  { id: 'Alnilam', label: 'Alnilam', desc: 'Firm, Lower middle pitch' },
  { id: 'Charon', label: 'Charon', desc: 'Informative, Lower pitch' },
  { id: 'Enceladus', label: 'Enceladus', desc: 'Breathy, Lower pitch' },
  { id: 'Fenrir', label: 'Fenrir', desc: 'Excitable, Lower middle pitch' },
  { id: 'Orus', label: 'Orus', desc: 'Firm, Lower middle pitch' },
  { id: 'Puck', label: 'Puck', desc: 'Upbeat, Middle pitch' },
  { id: 'Zephyr', label: 'Zephyr', desc: 'Bright, Higher pitch' },
  { id: 'Achernar', label: 'Achernar', desc: 'Soft, Higher pitch' },
  { id: 'Achird', label: 'Achird', desc: 'Friendly, Lower middle pitch' },
  { id: 'Iapetus', label: 'Iapetus', desc: 'Clear, Lower middle pitch' },
  { id: 'Schedar', label: 'Schedar', desc: 'Even, Lower middle pitch' },
  { id: 'Umbriel', label: 'Umbriel', desc: 'Easy-going, Lower middle pitch' },
];

export default function App() {
  const [lang, setLang] = useState<Language>('pt-BR');
  const [niche, setNiche] = useState<NicheKey>('Bíblia');
  const [subtheme, setSubtheme] = useState<string>('📖 79. Tito sã doutrina');
  const [tone, setTone] = useState<Tone>('profundo');
  const [selectedVoice, setSelectedVoice] = useState<Voice>('Orus');
  const [style, setStyle] = useState<Style>('confronto');
  const [duration, setDuration] = useState<DurationKey>('60s');
  
  const [isNicheDropdownOpen, setIsNicheDropdownOpen] = useState(false);
  const [isThemeDropdownOpen, setIsThemeDropdownOpen] = useState(false);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const [isDurationDropdownOpen, setIsDurationDropdownOpen] = useState(false);
  const [isStyleDropdownOpen, setIsStyleDropdownOpen] = useState(false);
  const [isVoiceDropdownOpen, setIsVoiceDropdownOpen] = useState(false);
  
  const [customTitle, setCustomTitle] = useState('');
  const [script, setScript] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [usedHooks, setUsedHooks] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('pj_used_hooks');
    if (saved) {
      try {
        return new Set(JSON.parse(saved));
      } catch (e) {
        return new Set();
      }
    }
    return new Set();
  });
  const [toast, setToast] = useState<string | null>(null);
  const [wordCount, setWordCount] = useState(0);
  const [scriptCount, setScriptCount] = useState(() => {
    const saved = localStorage.getItem('pj_script_count');
    return saved ? parseInt(saved) : 0;
  });

  const audioRef = useRef<HTMLAudioElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    localStorage.setItem('pj_used_hooks', JSON.stringify(Array.from(usedHooks)));
  }, [usedHooks]);

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setSubtheme(DB_SUBTEMAS[niche][0]);
    if (niche === 'Festa' || niche === 'Estilo do Texto' || niche === 'Personalidade da IA') {
      setStyle('inspiracional');
    } else if (niche === 'Oração' || niche === 'Motivação') {
      setStyle('confronto');
    }
  }, [niche]);

  useEffect(() => {
    const words = script.trim() ? script.trim().split(/\s+/).length : 0;
    setWordCount(words);
  }, [script]);

  useEffect(() => {
    localStorage.setItem('pj_script_count', scriptCount.toString());
  }, [scriptCount]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const clearAll = () => {
    setScript('');
    setAudioUrl(null);
    showToast('🗑️ LIMPO COM SUCESSO');
  };

  useEffect(() => {
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [audioUrl, playbackRate]);

  const gerarGanchoUnico = () => {
    const r = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];
    const totalPossibilities = HOOK_PARTS.p1.length * HOOK_PARTS.p2.length * HOOK_PARTS.p3.length;
    
    // If we've used most of the hooks, reset to avoid long loops
    if (usedHooks.size >= totalPossibilities * 0.9) {
      setUsedHooks(new Set());
    }

    let tentativa = 0;
    while (tentativa < 1000) {
      const gancho = `${r(HOOK_PARTS.p1)} ${r(HOOK_PARTS.p2)} ${r(HOOK_PARTS.p3)}`;
      if (!usedHooks.has(gancho)) {
        setUsedHooks(prev => new Set(prev).add(gancho));
        return gancho;
      }
      tentativa++;
    }
    return "Preste atenção nisso agora";
  };

  const generateScript = async () => {
    if (isGenerating || isSynthesizing) return;
    setIsGenerating(true);
    setScript('Conectando ao núcleo de IA...');
    setAudioUrl(null);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      setScript('ERRO: Chave API (GEMINI_API_KEY) não encontrada no ambiente.');
      setIsGenerating(false);
      showToast("❌ CHAVE API AUSENTE");
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    const gancho = gerarGanchoUnico();
    const targetWords = DURATION_WORD_MAP[duration];
    const tituloLimpo = (customTitle || subtheme).replace(/^[^\w\s]+ \d+\. /, '').toUpperCase();

    const systemInstruction = `
Você é um roteirista de elite especializado em vídeos curtos e impactantes.
Sua missão é criar um roteiro que prenda a atenção desde o primeiro segundo e entregue uma mensagem poderosa.

REGRAS DE OURO:
- Comece OBRIGATORIAMENTE com o gancho fornecido.
- Use frases curtas e diretas.
- Sem descrições de cena ou estilo cinema (apenas o texto falado).
- Tom de autoridade, verdade e peso espiritual/emocional.
- Máximo de ${targetWords} palavras.
- Finalize com um CTA (Chamada para Ação) invisível ou direto que provoque reflexão ou reação.
- Idioma: ${LANGUAGES.find(l => l.code === lang)?.label || lang}.
- NÃO crie um novo título. Use exatamente o tema fornecido.
- ORAÇÕES (Nicho Oração): Devem ser escritas OBRIGATORIAMENTE em PRIMEIRA PESSOA DO SINGULAR (Eu, me, meu, minha), como se o próprio espectador estivesse falando diretamente com Deus. NÃO use terceira pessoa (como "Deus vai te ajudar", "Ele te ama", "Confie que Deus fará"). Fale diretamente COM Deus (como "Senhor, me ajuda", "Pai, eu confio em Ti", "Abençoa o meu caminho"). O espectador deve poder repetir as palavras como sua própria oração pessoal.

FORMATO DE RESPOSTA (SIGA RIGOROSAMENTE):
TEXTO: [O roteiro completo começando obrigatoriamente com o gancho fornecido]
PERGUNTA: [Uma pergunta final curta para gerar comentários]
`;

    const extraOracaoRule = niche === 'Oração'
      ? `\n\n- REGRA CRÍTICA PARA ORAÇÃO (PRIMEIRA PESSOA): O roteiro deve ser escrito inteiramente na PRIMEIRA PESSOA DO SINGULAR (Eu, me, meu, minha, nós, nos) e falar DIRETAMENTE COM DEUS (ex: "Senhor, eu coloco minha vida em Tuas mãos. Me ajuda a vencer as minhas lutas...").
  NÃO diga coisas na terceira pessoa como "Deus vai te abençoar" ou "Ele ouve suas orações". Em vez disso, fale na primeira pessoa direcionado a Deus: "Pai, eu sei que Tu ouves a minha voz", "Senhor, abençoa a minha vida". A pessoa que assiste deve poder repetir a oração como se fosse dela mesma.`
      : '';

    const userPrompt = `
Crie um roteiro curto e forte.

- Nicho: ${niche}
- Tema: ${tituloLimpo}
- Tom: ${style === 'confronto' ? 'Confronto/Verdade Crua' : 'Inspiracional/Acolhedor'}
- Comece com: ${gancho}
- Direto e impactante.
- Final com CTA.${extraOracaoRule}
`;

    try {
      console.log("Iniciando geração com Gemini...");
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: userPrompt,
        config: {
          systemInstruction: systemInstruction,
          temperature: 1,
          topP: 0.95,
          topK: 64,
        }
      });

      console.log("Resposta recebida:", response);
      
      const text = response.text || '';
      if (!text) {
        throw new Error("Resposta da IA veio vazia.");
      }

      let scriptBody = '';
      let question = '';

      // Robust parsing using labels
      const textMatch = text.match(/TEXTO:\s*([\s\S]*?)(?=PERGUNTA:|$)/i);
      const questionMatch = text.match(/PERGUNTA:\s*([\s\S]*)/i);

      if (textMatch) scriptBody = textMatch[1].trim();
      if (questionMatch) question = questionMatch[1].trim();

      // Fallback if labels are missing but structure is there
      if (!scriptBody && text) {
        const lines = text.split('\n').filter(l => l.trim());
        if (lines.length > 1 && (lines[0].toUpperCase().includes('ORAÇÃO') || lines[0].toUpperCase().includes('ROTEIRO') || lines[0].toUpperCase().includes('TÍTULO'))) {
           scriptBody = lines.slice(1).join('\n').trim();
        } else {
           scriptBody = text;
        }
      }
      
      let finalDisplay = scriptBody;
      if (question) {
        // Remove "PERGUNTA:" label if it leaked into the question string
        const cleanQuestion = question.replace(/^(?:\d+\.\s*)?PERGUNTA:\s*/mi, '').trim();
        finalDisplay += '\n\n' + cleanQuestion;
      }

      setScript(finalDisplay);
      setScriptCount(prev => prev + 1);
      showToast("✅ ROTEIRO GERADO!");
      
    } catch (err) {
      console.error("Erro na geração:", err);
      let errorMsg = 'Erro desconhecido';
      if (err instanceof Error) {
        errorMsg = err.message;
        if (errorMsg.includes('API key not valid')) {
          errorMsg = 'Chave API inválida. Verifique suas configurações no menu Settings.';
        } else if (errorMsg.includes('permission') || errorMsg.includes('403')) {
          errorMsg = 'Erro de Permissão (403). Verifique se sua Chave API tem permissão para o Gemini API e se não possui restrições de IP/Referrer.';
        } else if (errorMsg.includes('safety')) {
          errorMsg = 'O conteúdo foi bloqueado pelos filtros de segurança da IA.';
        }
      }
      setScript(`ERRO NA GERAÇÃO: ${errorMsg}`);
      showToast("❌ ERRO AO GERAR");
    } finally {
      setIsGenerating(false);
    }
  };

  const synthVoice = async (textOverride?: string) => {
    let textToSynthesize = (textOverride || script).trim()
      .replace(/^\d+\.\s*TÍTULO:.*$/mi, '')
      .replace(/^\d+\.\s*TEXTO:/mi, '')
      .replace(/^\d+\.\s*PERGUNTA:/mi, '')
      .replace(/^TÍTULO:.*$/mi, '')
      .replace(/^🎬 ROTEIRO.*$/mi, '')
      .replace(/^TEXTO:/mi, '')
      .replace(/^PERGUNTA:/mi, '')
      .trim();

    if (!textToSynthesize || isSynthesizing) {
      if (!textToSynthesize && !isSynthesizing) {
        showToast("⚠️ GERE UM ROTEIRO PRIMEIRO!");
      }
      return;
    }
    setIsSynthesizing(true);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      showToast("❌ CHAVE API AUSENTE");
      setIsSynthesizing(false);
      return;
    }

    const ai = new GoogleGenAI({ apiKey });
    
    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text: textToSynthesize }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: selectedVoice }
            }
          }
        }
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
      if (base64Audio) {
        const audioBlob = pcmToWav(base64Audio, 24000);
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        showToast("🎙️ VOZ PRONTA!");
      } else {
        throw new Error("A IA não retornou dados de áudio.");
      }
    } catch (err) {
      console.error("Erro na síntese:", err);
      let errorMsg = 'Erro na síntese de voz';
      if (err instanceof Error) {
        if (err.message.includes('403') || err.message.includes('permission')) {
          errorMsg = 'Sua chave API não tem permissão para usar esta voz. Use o "PREVIEW VOZ (LOCAL)".';
        } else {
          errorMsg = err.message;
        }
      }
      showToast(`❌ ${errorMsg}`);
    } finally {
      setIsSynthesizing(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(script);
    showToast("📋 COPIADO COM SUCESSO!");
  };

  const copyToClipboardUppercase = () => {
    navigator.clipboard.writeText(script.toUpperCase());
    showToast("📋 COPIADO EM MAIÚSCULAS!");
  };

  const falarTextoSemParadas = (textoOriginal: string) => {
    if (!textoOriginal) {
      showToast("⚠️ NADA PARA FALAR!");
      return;
    }
    
    const sintese = window.speechSynthesis;
    sintese.cancel(); // Parar qualquer fala anterior
    
    // 1. Limpeza do texto: substituímos pontos e vírgulas por espaços simples
    // Isso evita que o motor de TTS faça pausas de 500ms a 1s.
    let textoLimpo = textoOriginal
        .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, " ") // Remove pontuação
        .replace(/\s{2,}/g, " "); // Remove espaços duplos resultantes

    const utterance = new SpeechSynthesisUtterance(textoLimpo);

    // 2. Configurações de Fluidez
    utterance.rate = 1.1;  // Um pouco mais rápido que o normal (1.0) evita "arrastar" a voz
    utterance.pitch = 1.0; // Mantém o tom natural
    utterance.lang = lang; // Usar a linguagem selecionada no app

    // 3. Execução
    sintese.speak(utterance);
    showToast("🔊 PREVIEW INICIADO");
  };

  const copyTitle = () => {
    const titleToCopy = (customTitle || subtheme).replace(/^[^\w\s]+ \d+\. /, '').toUpperCase();
    navigator.clipboard.writeText(titleToCopy);
    showToast("📋 TÍTULO COPIADO!");
  };

  const downloadAudio = () => {
    if (!audioUrl) return;
    const a = document.createElement('a');
    a.href = audioUrl;
    a.download = `roteiro-${subtheme.toLowerCase().replace(/\s+/g, '-')}.wav`;
    a.click();
  };

  const currentLang = LANGUAGES.find(l => l.code === lang) || LANGUAGES[0];

  return (
    <div className="min-h-screen bg-black text-white selection:bg-yellow-400 selection:text-black font-sans pb-20">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -50, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -50, x: '-50%' }}
            className="fixed top-6 left-1/2 px-6 py-2 rounded-full bg-yellow-400 text-black text-[10px] font-black z-[10000] shadow-2xl uppercase flex items-center gap-2"
          >
            <CheckCircle2 size={14} />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-md mx-auto p-5">
        <header className="flex justify-between items-start mb-6 border-b border-zinc-800 pb-5">
          <div>
            <h1 className="text-3xl font-black text-yellow-400 italic tracking-tighter leading-none">PJ ROTEIROS</h1>
            <p className="text-[9px] font-bold text-zinc-500 tracking-[0.2em] uppercase italic mt-1">V10 ULTRA • {scriptCount} ROTEIROS GERADOS</p>
          </div>
          <button 
            onClick={clearAll}
            className="bg-zinc-900 border border-zinc-700 px-3 py-2 rounded-lg text-[9px] font-black text-red-500 uppercase flex items-center gap-1 hover:bg-red-500/10 transition-colors"
          >
            <Trash2 size={12} />
            LIMPAR
          </button>
        </header>

        <div className="bg-zinc-900/80 backdrop-blur-xl border border-zinc-800 rounded-2xl p-4 mb-4 space-y-6">
          {/* Language Selection Dropdown */}
          <div className="relative">
            <label className="text-[9px] font-black text-zinc-500 uppercase mb-2 block tracking-widest">Idioma de Saída</label>
            <button 
              onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
              className="w-full bg-black border-2 border-zinc-800 p-4 rounded-xl text-white font-black text-[11px] flex justify-between items-center uppercase outline-none hover:border-zinc-700 transition-colors"
            >
              <span className="flex items-center gap-2">
                {currentLang.label}
              </span>
              <Globe size={14} className={`transition-transform ${isLangDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {isLangDropdownOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="absolute z-50 w-full mt-2 bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl max-h-60 overflow-y-auto custom-scroll"
                >
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => {
                        setLang(l.code);
                        setIsLangDropdownOpen(false);
                      }}
                      className="w-full p-4 text-left border-b border-zinc-800 last:border-none hover:bg-yellow-400 hover:text-black transition-colors text-[10px] font-black uppercase flex items-center gap-3"
                    >
                      {l.label}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Style Selection Dropdown */}
          <div className="relative">
            <label className="text-[9px] font-black text-zinc-500 uppercase mb-2 block tracking-widest">Estilo do Texto</label>
            <button 
              onClick={() => setIsStyleDropdownOpen(!isStyleDropdownOpen)}
              className="w-full bg-black border-2 border-zinc-800 p-4 rounded-xl text-white font-black text-[11px] flex justify-between items-center uppercase outline-none hover:border-zinc-700 transition-colors"
            >
              {style === 'confronto' ? '🔥 CONFRONTO' : '✨ INSPIRACIONAL'}
              <ChevronDown size={14} className={`transition-transform ${isStyleDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {isStyleDropdownOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="absolute z-50 w-full mt-2 bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl"
                >
                  {['confronto', 'inspiracional'].map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setStyle(s as Style);
                        setIsStyleDropdownOpen(false);
                      }}
                      className="w-full p-4 text-left border-b border-zinc-800 last:border-none hover:bg-yellow-400 hover:text-black transition-colors text-[10px] font-black uppercase"
                    >
                      {s === 'confronto' ? '🔥 CONFRONTO' : '✨ INSPIRACIONAL'}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Niche Dropdown (White) */}
          <div className="relative">
            <label className="text-[9px] font-black text-zinc-500 uppercase mb-2 block tracking-widest text-center">Nicho do Canal</label>
            <button 
              onClick={() => setIsNicheDropdownOpen(!isNicheDropdownOpen)}
              className="w-full bg-white border-2 border-zinc-200 p-4 rounded-xl text-black font-black text-[11px] flex justify-between items-center uppercase outline-none hover:bg-zinc-100 transition-colors"
            >
              <span className="flex items-center gap-2">
                <span>{NICHE_EMOJIS[niche]}</span>
                {niche}
              </span>
              <ChevronDown size={14} className={`transition-transform ${isNicheDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {isNicheDropdownOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="absolute z-50 w-full mt-2 bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-2xl"
                >
                  {(Object.keys(DB_SUBTEMAS) as NicheKey[]).map((n) => (
                    <button
                      key={n}
                      onClick={() => {
                        setNiche(n);
                        setIsNicheDropdownOpen(false);
                      }}
                      className="w-full p-4 text-left border-b border-zinc-100 last:border-none hover:bg-yellow-400 text-black transition-colors text-[10px] font-black uppercase flex items-center gap-2"
                    >
                      <span>{NICHE_EMOJIS[n]}</span>
                      {n}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Theme Dropdown (Black) */}
          <div className="relative">
            <label className="text-[9px] font-black text-zinc-500 uppercase mb-2 block tracking-widest">Subtema Específico</label>
            <button 
              onClick={() => setIsThemeDropdownOpen(!isThemeDropdownOpen)}
              className="w-full bg-black border-2 border-zinc-800 p-4 rounded-xl text-yellow-400 font-black text-[11px] flex justify-between items-center uppercase outline-none hover:border-zinc-700 transition-colors"
            >
              <span className="truncate pr-2">{subtheme || 'SELECIONE UM TEMA'}</span>
              <ChevronDown size={14} className={`transition-transform ${isThemeDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {isThemeDropdownOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="absolute z-50 w-full mt-2 bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl max-h-60 overflow-y-auto custom-scroll"
                >
                  {DB_SUBTEMAS[niche].map((t) => (
                    <button
                      key={t}
                      onClick={() => {
                        setSubtheme(t);
                        setIsThemeDropdownOpen(false);
                      }}
                      className="w-full p-4 text-left border-b border-zinc-800 last:border-none hover:bg-yellow-400 hover:text-black transition-colors text-[10px] font-black uppercase"
                    >
                      {t}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Custom Title Input */}
          <div>
            <label className="text-[9px] font-black text-zinc-500 uppercase mb-2 block tracking-widest">Título do Roteiro</label>
            <input
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              className="w-full bg-black border-2 border-zinc-800 p-4 rounded-xl text-white font-black text-[11px] uppercase outline-none focus:border-yellow-400 transition-colors"
              placeholder="DIGITE O TÍTULO..."
            />
          </div>

          {/* Narrator Selection Dropdown */}
          <div className="relative">
            <label className="text-[9px] font-black text-zinc-500 uppercase mb-2 block tracking-widest text-center">Narrador (VOZES MASCULINAS)</label>
            <button 
              onClick={() => setIsVoiceDropdownOpen(!isVoiceDropdownOpen)}
              className="w-full bg-black border-2 border-zinc-800 p-4 rounded-xl text-yellow-400 font-black text-[11px] flex justify-between items-center uppercase outline-none hover:border-zinc-700 transition-colors"
            >
              <span className="flex flex-col items-start leading-none">
                <span>{selectedVoice}</span>
                <span className="text-[8px] text-zinc-500 mt-1 lowercase font-medium">{MALE_VOICES.find(v => v.id === selectedVoice)?.desc}</span>
              </span>
              <Mic size={14} className={`transition-transform ${isVoiceDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {isVoiceDropdownOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="absolute z-60 w-full mt-2 bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl max-h-60 overflow-y-auto custom-scroll"
                >
                  {MALE_VOICES.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        setSelectedVoice(v.id);
                        setIsVoiceDropdownOpen(false);
                      }}
                      className="w-full p-3 text-left border-b border-zinc-800 last:border-none hover:bg-yellow-400 hover:text-black transition-colors"
                    >
                      <div className="text-[10px] font-black uppercase">{v.label}</div>
                      <div className="text-[8px] opacity-70 lowercase">{v.desc}</div>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Tone Selection */}
          <div>
            <label className="text-[9px] font-black text-zinc-500 uppercase mb-3 block text-center tracking-widest">Peso e Estilo da Fala</label>
            <div className="grid grid-cols-4 gap-2">
              {(['suave', 'firme', 'profundo', 'emocional', 'calmo', 'autoritário', 'entusiasmado'] as Tone[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  className={`py-2.5 rounded-xl text-[8px] font-black border uppercase transition-all ${
                    tone === t 
                      ? 'bg-yellow-400 border-yellow-400 text-black scale-105' 
                      : 'bg-zinc-950 border-zinc-800 text-zinc-500'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Duration Selection Dropdown */}
          <div className="relative">
            <label className="text-[9px] font-black text-zinc-500 uppercase mb-2 block text-center tracking-widest">Duração Estimada</label>
            <button 
              onClick={() => setIsDurationDropdownOpen(!isDurationDropdownOpen)}
              className="w-full bg-black border-2 border-zinc-800 p-4 rounded-xl text-yellow-400 font-black text-[11px] flex justify-between items-center uppercase outline-none hover:border-zinc-700 transition-colors"
            >
              {duration}
              <ChevronDown size={14} className={`transition-transform ${isDurationDropdownOpen ? 'rotate-180' : ''}`} />
            </button>
            <AnimatePresence>
              {isDurationDropdownOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="absolute z-50 w-full mt-2 bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-2xl max-h-60 overflow-y-auto custom-scroll"
                >
                  {(Object.keys(DURATION_WORD_MAP) as DurationKey[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => {
                        setDuration(d);
                        setIsDurationDropdownOpen(false);
                      }}
                      className="w-full p-4 text-left border-b border-zinc-800 last:border-none hover:bg-yellow-400 hover:text-black transition-colors text-[10px] font-black uppercase"
                    >
                      {d}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <button 
          onClick={generateScript}
          disabled={isGenerating}
          className={`w-full py-6 rounded-2xl font-black text-black text-sm uppercase transition-all shadow-xl active:scale-95 mb-6 flex items-center justify-center gap-3 ${
            isGenerating
              ? 'bg-yellow-400/50 cursor-not-allowed animate-pulse' 
              : 'bg-yellow-400 hover:bg-yellow-300'
          }`}
        >
          {isGenerating ? (
            <>
              <Loader2 className="animate-spin" size={20} />
              GERANDO ROTEIRO...
            </>
          ) : (
            <>
              🔥 GERAR ROTEIRO
            </>
          )}
        </button>

        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-zinc-900 border-2 border-zinc-800 rounded-3xl p-6 shadow-2xl"
          >
            <div className="mb-4 pb-4 border-b border-zinc-800 flex flex-col gap-1">
              <span className="text-[8px] font-black text-zinc-600 uppercase tracking-widest">Título do Roteiro</span>
              <h2 className="text-yellow-400 font-black text-sm uppercase tracking-[0.1em] italic leading-tight">
                {customTitle || 'SEM TÍTULO'}
              </h2>
            </div>

            <textarea 
              ref={textareaRef}
              value={script}
              onChange={(e) => setScript(e.target.value)}
              className="w-full bg-transparent text-sm leading-relaxed text-zinc-200 font-medium border-none resize-none mb-2 h-80 custom-scroll outline-none"
              placeholder="Digite seu próprio texto aqui ou clique em GERAR acima para usar a IA..."
            />
            
            <div className="flex justify-between items-center mb-6">
              <div className="text-[10px] text-yellow-500 font-black uppercase tracking-tighter">
                {wordCount} PALAVRAS
              </div>
              <div className="text-[9px] text-zinc-500 font-bold uppercase flex items-center gap-1">
                <div className={`w-1.5 h-1.5 rounded-full ${isGenerating ? 'bg-yellow-400 animate-ping' : 'bg-green-500'}`} />
                {isGenerating ? 'GERANDO...' : 'SISTEMA PRONTO'}
              </div>
            </div>
            
            <div className="flex flex-col gap-3">
              <button 
                onClick={copyTitle}
                className="bg-zinc-800 text-white py-4 rounded-xl font-black text-[10px] uppercase italic border border-zinc-700 transition-colors flex items-center justify-center gap-2 w-full hover:bg-zinc-700"
              >
                <Copy size={14} />
                COPIAR TÍTULO
              </button>
              
              <button 
                onClick={copyToClipboard}
                disabled={!script}
                className={`bg-zinc-800 text-white py-4 rounded-xl font-black text-[10px] uppercase italic border border-zinc-700 transition-colors flex items-center justify-center gap-2 w-full ${!script ? 'opacity-50 cursor-not-allowed' : 'hover:bg-zinc-700'}`}
              >
                <Copy size={14} />
                COPIAR TEXTO
              </button>

              <button 
                onClick={copyToClipboardUppercase}
                disabled={!script}
                className={`bg-zinc-800 text-white py-4 rounded-xl font-black text-[10px] uppercase italic border border-zinc-700 transition-colors flex items-center justify-center gap-2 w-full ${!script ? 'opacity-50 cursor-not-allowed' : 'hover:bg-zinc-700'}`}
              >
                <Copy size={14} />
                COPIAR EM MAIÚSCULAS
              </button>

              <button 
                onClick={() => synthVoice()}
                disabled={isSynthesizing || !script}
                className={`py-5 rounded-xl font-black text-[12px] uppercase italic flex items-center justify-center gap-3 active:scale-95 transition-all w-full ${
                  isSynthesizing 
                    ? 'bg-red-600/50 cursor-not-allowed' 
                    : 'bg-red-600 hover:bg-red-500 text-white'
                }`}
              >
                {isSynthesizing ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    SINTETIZANDO...
                  </>
                ) : (
                  <>
                    <Mic size={18} />
                    SINTETIZAR TEXTO
                  </>
                )}
              </button>

              <button 
                onClick={() => falarTextoSemParadas(script)}
                disabled={!script}
                className={`py-4 rounded-xl font-black text-[10px] uppercase italic border border-zinc-700 transition-colors flex items-center justify-center gap-2 w-full ${!script ? 'opacity-50 cursor-not-allowed' : 'bg-zinc-800 text-white hover:bg-zinc-700'}`}
              >
                <Mic size={14} />
                PREVIEW VOZ (LOCAL)
              </button>

              <button 
                onClick={() => window.speechSynthesis.cancel()}
                className="bg-zinc-900 text-zinc-500 py-2 rounded-xl font-black text-[8px] uppercase tracking-widest border border-zinc-800 hover:text-white hover:border-zinc-700 transition-all"
              >
                PARAR PREVIEW LOCAL
              </button>
            </div>

            {audioUrl && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="border-t border-zinc-800 mt-6 pt-6 text-center"
              >
                <div className="bg-black p-4 rounded-2xl mb-4 border border-zinc-800">
                  <div className="flex justify-between items-center mb-3 px-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-black text-zinc-600 uppercase tracking-widest">Velocidade</span>
                      <div className="flex gap-1">
                        {[1, 1.2, 1.4, 1.6].map((rate) => (
                          <button
                            key={rate}
                            onClick={() => setPlaybackRate(rate)}
                            className={`text-[8px] font-black px-1.5 py-0.5 rounded border transition-all ${
                              playbackRate === rate 
                                ? 'bg-yellow-400 border-yellow-400 text-black' 
                                : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-700'
                            }`}
                          >
                            {rate}x
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => {
                        setAudioUrl(null);
                        showToast('🎙️ ÁUDIO REMOVIDO');
                      }}
                      className="text-red-500 hover:text-red-400 transition-colors p-1"
                      title="APAGAR ÁUDIO"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <audio 
                    ref={audioRef}
                    src={audioUrl} 
                    controls 
                    className="w-full h-10"
                  />
                </div>
                <button 
                  onClick={downloadAudio}
                  className="w-full bg-green-600 text-white py-4 rounded-xl font-black text-[10px] uppercase italic shadow-lg active:scale-95 hover:bg-green-500 transition-colors flex items-center justify-center gap-2"
                >
                  <Download size={14} />
                  BAIXAR ÁUDIO (.WAV)
                </button>
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>

      <style>{`
        .custom-scroll::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scroll::-webkit-scrollbar-thumb {
          background: #3f3f46;
          border-radius: 10px;
        }
        .custom-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
      `}</style>
    </div>
  );
}
