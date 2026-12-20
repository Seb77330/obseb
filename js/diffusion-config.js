/* MESA : les deux réglages du direct sans OBS. Ils sont publics par nature (rien de secret ici).
   - youtubeClientId : l'identifiant de l'application Google de MESA (console Google Cloud, « ID client OAuth », type
     « Application Web »). Tant qu'il est vide, le bouton « Connecter YouTube » n'apparaît pas et tout marche comme avant
     (clé de stream collée à la main).
   - relais : l'adresse HTTPS du relais MESA (serveur/cloud-init.yaml), par exemple https://12-34-56-78.sslip.io
     C'est lui qui recopie la vidéo montée par le navigateur vers YouTube (YouTube n'accepte pas le WebRTC).
     Vide : YouTube reste « pas encore possible » sans OBS. */
'use strict';
const DIFFUSION_CONFIG = {
  youtubeClientId: '653944057063-tgtv58kl8fdhqht57hgtt1h3c01pue9k.apps.googleusercontent.com',
  relais: '',
};
