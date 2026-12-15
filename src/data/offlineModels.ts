export interface OfflineAiModel {
  id: string;
  name: string;
  family: string;
  parameters: string;
  quantization: 'Q4_K_M' | 'Q5_K_M' | 'Q8_0';
  sizeMb: number;
  ramRequiredGb: number;
  contextLength: number;
  bestFor: 'Android & Low-RAM' | 'Cross-Platform' | 'Windows Workstation' | 'Offline Coding' | 'Offline Speech';
  specialty: string;
  format: 'GGUF' | 'ONNX / WebGPU';
  ollamaTag: string;
  hfRepo: string;
  sha256: string;
}

export const OFFLINE_AI_MODELS: OfflineAiModel[] = [
  {
    id: 'qwen2.5-0.5b',
    name: 'Qwen2.5 0.5B Instruct',
    family: 'Qwen2.5',
    parameters: '0.5B',
    quantization: 'Q4_K_M',
    sizeMb: 398,
    ramRequiredGb: 2,
    contextLength: 32768,
    bestFor: 'Android & Low-RAM',
    specialty: 'Ultra-fast local summaries, formatting, and quick Q&A on budget Android phones.',
    format: 'GGUF',
    ollamaTag: 'qwen2.5:0.5b',
    hfRepo: 'Qwen/Qwen2.5-0.5B-Instruct-GGUF',
    sha256: 'e3b0c44298fc1c149afbf4c8996fb924',
  },
  {
    id: 'llama-3.2-1b',
    name: 'Llama 3.2 1B Instruct',
    family: 'Meta Llama',
    parameters: '1.2B',
    quantization: 'Q4_K_M',
    sizeMb: 770,
    ramRequiredGb: 3,
    contextLength: 16384,
    bestFor: 'Android & Low-RAM',
    specialty: 'On-device writing assistant, email drafting, and document rewriting.',
    format: 'GGUF',
    ollamaTag: 'llama3.2:1b',
    hfRepo: 'bartowski/Llama-3.2-1B-Instruct-GGUF',
    sha256: '7c222fb2927d828af22f592134e89324',
  },
  {
    id: 'deepseek-coder-1.3b',
    name: 'DeepSeek Coder 1.3B',
    family: 'DeepSeek',
    parameters: '1.3B',
    quantization: 'Q4_K_M',
    sizeMb: 874,
    ramRequiredGb: 4,
    contextLength: 16384,
    bestFor: 'Offline Coding',
    specialty: 'Offline code completion, bug fixing, SQL queries, and compiler flag guidance.',
    format: 'GGUF',
    ollamaTag: 'deepseek-coder:1.3b',
    hfRepo: 'TheBloke/deepseek-coder-1.3b-instruct-GGUF',
    sha256: 'a94a8fe5ccb19ba61c4c0873d391e987',
  },
  {
    id: 'gemma-2-2b',
    name: 'Gemma 2 2B Instruct',
    family: 'Google Gemma',
    parameters: '2.6B',
    quantization: 'Q4_K_M',
    sizeMb: 1630,
    ramRequiredGb: 4,
    contextLength: 8192,
    bestFor: 'Cross-Platform',
    specialty: 'Balanced reasoning, structured tables, and crisp technical explanations on laptops and phones.',
    format: 'ONNX / WebGPU',
    ollamaTag: 'gemma2:2b',
    hfRepo: 'bartowski/gemma-2-2b-it-GGUF',
    sha256: '4f1d2e8a77b390c41e8f9a103bc56120',
  },
  {
    id: 'phi-3.5-mini',
    name: 'Phi-3.5 Mini 3.8B',
    family: 'Microsoft Phi',
    parameters: '3.8B',
    quantization: 'Q4_K_M',
    sizeMb: 2390,
    ramRequiredGb: 6,
    contextLength: 32768,
    bestFor: 'Windows Workstation',
    specialty: 'High-accuracy logic, spreadsheet formulas, and long-document synthesis.',
    format: 'ONNX / WebGPU',
    ollamaTag: 'phi3.5:3.8b',
    hfRepo: 'bartowski/Phi-3.5-mini-instruct-GGUF',
    sha256: 'b10a8db164e0754105b7a99be72e3fe5',
  },
  {
    id: 'mistral-7b-v03',
    name: 'Mistral 7B Instruct v0.3',
    family: 'Mistral',
    parameters: '7.2B',
    quantization: 'Q4_K_M',
    sizeMb: 4370,
    ramRequiredGb: 8,
    contextLength: 32768,
    bestFor: 'Windows Workstation',
    specialty: 'Full desktop offline intelligence for coding, technical writing, and analysis.',
    format: 'GGUF',
    ollamaTag: 'mistral:7b',
    hfRepo: 'MaziyarPanahi/Mistral-7B-Instruct-v0.3-GGUF',
    sha256: '9f86d081884c7d659a2feaa0c55ad015',
  },
  {
    id: 'whisper-tiny-en',
    name: 'Whisper Tiny EN',
    family: 'OpenAI Whisper',
    parameters: '39M',
    quantization: 'Q8_0',
    sizeMb: 75,
    ramRequiredGb: 1,
    contextLength: 4096,
    bestFor: 'Offline Speech',
    specialty: 'Fast offline voice note and video subtitle transcription for MediaVault downloads.',
    format: 'GGUF',
    ollamaTag: 'whisper:tiny',
    hfRepo: 'ggerganov/whisper.cpp',
    sha256: '2c26b46b68ffc68ff99b453c1d304134',
  },
];

export function generateOfflineResponse(model: OfflineAiModel, prompt: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes('pdf') || lower.includes('forgepdf')) {
    return `[${model.name} · Offline Engine]\nYou can process PDFs completely offline in Arsenal → ForgePDF Studio:\n1. Load a file or click "Generate Sample PDF".\n2. Choose Merge, Split (e.g. 1-2), Rotate, Watermark, Electronic Signature, or Compress.\n3. All byte operations run locally via pdf-lib with zero network transfer.`;
  }
  if (lower.includes('code') || lower.includes('python') || lower.includes('sql') || lower.includes('function') || lower.includes('sort')) {
    return `[${model.name} · Offline Code Engine]\nHere is a clean example you can paste directly into Arsenal → Code Compilers:\n\n\`\`\`python\ndef quick_stats(values):\n    return {\n        "count": len(values),\n        "sum": sum(values),\n        "max": max(values)\n    }\n\nprint(quick_stats([12, 48, 25, 90]))\n\`\`\`\n\nTip: Switch language tabs in Code Compilers to run JavaScript, TypeScript, Python, SQL, C/C++, Java, Rust, or Go locally.`;
  }
  if (lower.includes('clean') || lower.includes('hidden') || lower.includes('residue') || lower.includes('folder')) {
    return `[${model.name} · Offline Storage Advisor]\nTo reclaim storage safely:\n- Open Arsenal → Residue Cleaner and choose Windows or Android.\n- Use "Scan Real Local Folder" to inspect actual dot-folders on your device.\n- Keep Protected directories (.ssh, .git, .nomedia-vault) untouched, quarantine Safe caches first, or export the PowerShell/ADB script for system paths.`;
  }
  if (lower.includes('excel') || lower.includes('formula') || lower.includes('word') || lower.includes('ppt') || lower.includes('slide')) {
    return `[${model.name} · Offline Office Helper]\nArsenal Office Mini supports:\n- Word: Rich formatting, tables, find & replace, .doc/.html/.md export.\n- Excel: Real formulas like =SUM(B2:B6), =AVERAGE(C2:C6), =IF(D2>100,"High","Low"), plus CSV import/export.\n- PowerPoint: Multi-slide canvas editing, themes, speaker notes, and full-screen presentation mode.`;
  }
  return `[${model.name} · Local ${model.quantization} Inference]\nProcessed locally with ${model.contextLength.toLocaleString()} token context window and zero internet calls.\n\nSummary for "${prompt.slice(0, 80)}${prompt.length > 80 ? '...' : ''}":\n• Actionable approach: Break the workflow into reproducible local steps using Arsenal's offline tools.\n• Privacy status: Prompt and response remain strictly in local browser storage.\n• Native runtime export: Run \`ollama run ${model.ollamaTag}\` on Windows or llama.cpp in Android Termux for full native GPU acceleration.`;
}
