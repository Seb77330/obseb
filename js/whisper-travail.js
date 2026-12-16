/* MESA : sous-titres avec Whisper, calculés sur l'ordinateur de la personne (aucun serveur MESA, rien à payer).
   Ce « travailleur » tourne à côté de la page pour ne pas la ralentir. Il reçoit de petits morceaux de voix
   (16 kHz, mono) et renvoie le texte. Deux modèles, au choix de l'animateur :
   - « base » : Whisper base (≈ 80 Mo), rapide, marche partout, même sans carte graphique ;
   - « turbo » : Whisper large-v3-turbo compressé (≈ 760 Mo), bien plus juste en français, mais seulement avec une
     carte graphique (WebGPU). Sans elle, ou si le chargement échoue, on repasse tout seul sur « base ».
   Le modèle se télécharge une seule fois depuis Hugging Face, puis il est gardé par le navigateur.
   La voix, elle, ne quitte jamais l'ordinateur.
   La bibliothèque (transformers.js, licence Apache-2.0) vient du CDN gratuit jsDelivr, version figée.
   Elle est chargée par import() DANS ce travailleur : la règle de sécurité des pages (script-src 'self') ne s'y applique
   pas. Si un jour le site envoie un en-tête Content-Security-Policy, il faudra y autoriser cdn.jsdelivr.net pour ce fichier. */
const BIBLIO = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@4.3.2/dist/transformers.min.js';
const MODELES = {
  base: 'onnx-community/whisper-base',
  turbo: 'onnx-community/whisper-large-v3-turbo',
};
let asr = null, chargement = null, utilise = '';

async function charger(voulu) {
  if (asr) return asr;
  if (!chargement) {
    chargement = (async () => {
      const { pipeline, env } = await import(BIBLIO);
      env.allowLocalModels = false;
      const progress_callback = p => {
        if (p && p.status === 'progress' && p.total) self.postMessage({ type: 'progres', fichier: p.file, charge: p.loaded, total: p.total });
      };
      // une carte graphique utilisable : navigator.gpu peut exister sans carte derrière (pilote, machine virtuelle…)
      let gpu = false;
      try { gpu = !!(self.navigator && self.navigator.gpu && await self.navigator.gpu.requestAdapter()); } catch (e) { gpu = false; }
      // le grand modèle : seulement avec la carte graphique (sur le processeur, il prendrait du retard sur la voix)
      if (voulu === 'turbo' && gpu) {
        try {
          const m = await pipeline('automatic-speech-recognition', MODELES.turbo, { device: 'webgpu', dtype: { encoder_model: 'q4', decoder_model_merged: 'q4' }, progress_callback });
          utilise = 'turbo';
          return m;
        } catch (e) { /* on passe au petit modèle */ }
      }
      utilise = 'base';
      if (gpu) {
        try {
          return await pipeline('automatic-speech-recognition', MODELES.base, { device: 'webgpu', dtype: { encoder_model: 'fp32', decoder_model_merged: 'q4' }, progress_callback });
        } catch (e) { /* on passe au processeur */ }
      }
      return await pipeline('automatic-speech-recognition', MODELES.base, { device: 'wasm', dtype: 'q8', progress_callback });
    })();
  }
  try {
    asr = await chargement;
    self.postMessage({ type: 'pret', modele: utilise });
    return asr;
  } catch (e) {
    chargement = null;
    throw e;
  }
}

self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'charger') await charger(data.modele);
    else if (data.type === 'audio') {
      const m = await charger(data.modele);
      // langue : « french » (par défaut) ou rien du tout, et Whisper reconnaît tout seul la langue parlée
      const options = { task: 'transcribe' };
      if (data.langue !== 'auto') options.language = 'french';
      const r = await m(data.audio, options);
      self.postMessage({ type: 'texte', id: data.id, texte: String((r && r.text) || '').trim() });
    }
  } catch (e) {
    self.postMessage({ type: 'erreur', id: data.id, message: String((e && e.message) || e).slice(0, 200) });
  }
};
