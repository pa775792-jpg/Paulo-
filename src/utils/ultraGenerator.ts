
const r = (a: string[]) => a[Math.floor(Math.random() * a.length)];

const abertura = [
  "Preste atenção nessa mensagem",
  "Existe algo que você precisa ouvir hoje",
  "Talvez esta palavra seja para você",
  "Escute isso com atenção",
  "Pare por um momento e reflita nisso",
  "Existe uma razão para você estar lendo isso agora",
  "Guarde essa mensagem no seu coração",
  "Ouça isso com muita atenção",
  "Talvez hoje Deus queira falar com você",
  "Esta mensagem pode mudar sua perspectiva"
];

const situacao = [
  "quando tudo parece difícil",
  "quando a mente está cansada",
  "quando a vida parece pesada",
  "quando você pensa em desistir",
  "quando parece que nada muda",
  "quando os problemas aumentam",
  "quando a esperança parece pequena",
  "quando o coração está aflito",
  "quando a fé parece fraca",
  "quando o caminho parece incerto"
];

const verdade = [
  "Deus ainda está trabalhando na sua história",
  "existe um propósito maior acontecendo",
  "a vitória já começou",
  "sua caminhada tem propósito",
  "Deus nunca abandona quem confia",
  "algo está sendo preparado para você",
  "Deus está abrindo caminhos",
  "grandes mudanças estão sendo preparadas",
  "Deus pode transformar qualquer situação"
];

const fe = [
  "continue caminhando",
  "não desista agora",
  "permaneça firme",
  "levante mais uma vez",
  "confie em Deus",
  "respire fundo e siga em frente",
  "mantenha sua fé",
  "acredite que tudo pode mudar",
  "não pare no meio do caminho",
  "fortaleça sua esperança"
];

const promessa = [
  "o melhor ainda está por vir",
  "sua história ainda não terminou",
  "a virada pode estar próxima",
  "grandes mudanças podem acontecer",
  "Deus pode transformar tudo",
  "milagres ainda acontecem",
  "novos caminhos podem surgir",
  "grandes vitórias podem chegar",
  "un novo tempo pode começar",
  "Deus pode abrir portas inesperadas"
];

const final = [
  "confie no processo",
  "permaneça na fé",
  "Deus está cuidando de tudo",
  "siga acreditando",
  "não pare agora",
  "continue lutando",
  "mantenha seu coração firme",
  "Deus é fiel",
  "o melhor ainda virá",
  "Deus está agindo agora"
];

export const limparTexto = (texto: string) => {
  return texto
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\.\.\./g, " ")
    .replace(/\.\s*\./g, ".") 
    .replace(/,\s*,/g, ",") 
    .trim();
};

const globalPhrases: Record<string, string[]> = {
  "en-US": [
    "God is still working in your life",
    "Do not give up now",
    "Your story is not over",
    "Keep moving forward with faith",
    "Something great is coming"
  ],
  "es-MX": [
    "Dios todavía está trabajando en tu vida",
    "No te rindas ahora",
    "Tu historia no ha terminado",
    "Sigue adelante con fe",
    "Algo grande viene para ti"
  ],
  "fr-FR": [
    "Dieu travaille encore dans ta vie",
    "N'abandonne pas maintenant",
    "Ton histoire n'est pas terminée",
    "Continue d'avancer avec foi",
    "Quelque chose de grand arrive"
  ],
  "it-IT": [
    "Dio sta ancora lavorando nella tua vida",
    "Non arrenderti ora",
    "La tua storia non è finita",
    "Continua con fede",
    "Qualcosa di grande sta arrivando"
  ],
  "ja-JP": [
    "神はまだあなたの人生で働いています",
    "今あきらめないでください",
    "あなたの物語はまだ終わっていません",
    "信仰を持って前に進み続けてください",
    "素晴らしいことが近づいています"
  ],
  "id-ID": [
    "Tuhan masih bekerja dalam hidupmu",
    "Jangan menyerah sekarang",
    "Ceritamu belum selesai",
    "Teruslah maju dengan iman",
    "Sesuatu yang besar akan datang"
  ]
};

export const ultraProfessionalGenerator = (niche: string, targetWords: number = 30, langCode: string = 'pt-BR') => {
  console.log(`Gerando Ultra: ${niche}, ${targetWords} palavras, idioma: ${langCode}`);
  let fullText = "";
  
  // If not Portuguese, use localized phrases if available, otherwise fallback to English
  if (!langCode.startsWith('pt')) {
    const phrases = globalPhrases[langCode] || globalPhrases["en-US"];
    
    let currentWords = 0;
    while (currentWords < targetWords) {
      fullText += r(phrases) + ". ";
      currentWords = fullText.trim().split(/\s+/).length;
      if (fullText.length > 20000) break;
    }
    const result = limparTexto(fullText);
    console.log("Resultado Ultra (Global):", result);
    return result;
  }

  const typeMap: Record<string, string> = {
    'Motivação': 'motivacao',
    'Pastor': 'pastor',
    'Pregador': 'pregacao',
    'Bíblia': 'biblia',
    'Oração': 'oracao',
    'Festa': 'motivacao'
  };

  const type = typeMap[niche] || 'motivacao';

  const generateOne = () => {
    let text = "";
    if (type === "motivacao") {
      text = `${r(abertura)}, ${r(situacao)}, ${r(fe)} porque ${r(promessa)}, ${r(final)}`;
    } else if (type === "pastor") {
      text = `${r(abertura)}, como pastor eu digo a você que ${r(verdade)}, ${r(fe)}, ${r(promessa)}`;
    } else if (type === "pregacao") {
      text = `Irmãos, ${r(situacao)} precisamos lembrar que ${r(verdade)}, ${r(fe)} porque ${r(promessa)}, ${r(final)}`;
    } else if (type === "biblia") {
      text = `${r(abertura)}, a Bíblia nos ensina que ${r(verdade)}, ${r(fe)}, ${r(promessa)}`;
    } else if (type === "oracao") {
      text = `Senhor meu Deus, neste momento eu me coloco na Tua presença, ${r(verdade)}, hoje eu peço que o Senhor fortaleça minha fé, ${r(promessa)}, amém`;
    } else {
      text = `${r(abertura)}, ${r(situacao)}, ${r(fe)} porque ${r(promessa)}, ${r(final)}`;
    }
    return text;
  };

  let currentWords = 0;
  while (currentWords < targetWords) {
    const block = generateOne();
    fullText += block + " ";
    currentWords = fullText.trim().split(/\s+/).length;
    if (fullText.length > 20000) break; 
  }

  const result = limparTexto(fullText);
  console.log("Resultado Ultra (PT):", result);
  return result;
};

export const ultraGenerator = () => ultraProfessionalGenerator('Motivação');
export const ultraPrayerGenerator = () => ultraProfessionalGenerator('Oração');
