/* MESA : quiz prêts à l'emploi, ajoutés une seule fois à la banque de questions (catégorie à part).
   Une question = { q, choix: [A, B, C, D], bonne: index de la bonne réponse, duree: secondes }. */
'use strict';
const QUIZ_PRETS = [
  { id: 'dune-villeneuve-1', cat: 'Dune', questions: [
    { q: 'Sur quelle planète la famille Atréides s\u2019installe-t-elle au début de Dune (2021)\u202f?', choix: ['Caladan', 'Arrakis', 'Giedi Prime', 'Kaitain'], bonne: 1 },
    { q: 'Qui joue Paul Atréides dans la trilogie de Denis Villeneuve\u202f?', choix: ['Tom Holland', 'Austin Butler', 'Timothée Chalamet', 'Ansel Elgort'], bonne: 2 },
    { q: 'Qui compose la musique des films de Villeneuve\u202f?', choix: ['John Williams', 'Hans Zimmer', 'Ludwig Göransson', 'Jóhann Jóhannsson'], bonne: 1 },
    { q: 'Combien d\u2019Oscars Dune (2021) a-t-il remportés\u202f?', choix: ['2', '4', '6', '8'], bonne: 2 },
    { q: 'Comment s\u2019appelle l\u2019aiguille empoisonnée de l\u2019épreuve de la boîte, au début du premier film\u202f?', choix: ['Le krys', 'Le gom jabbar', 'Le distrans', 'Le shigavrille'], bonne: 1 },
    { q: 'Qui incarne la mère de Paul, dame Jessica\u202f?', choix: ['Rebecca Ferguson', 'Charlotte Rampling', 'Léa Seydoux', 'Florence Pugh'], bonne: 0 },
    { q: 'Qui joue Feyd-Rautha Harkonnen dans Dune\u00a0: Deuxième partie\u202f?', choix: ['Dave Bautista', 'Austin Butler', 'Barry Keoghan', 'Jacob Elordi'], bonne: 1 },
    { q: 'Quel nom fremen Paul prend-il, celui d\u2019une petite souris du désert\u202f?', choix: ['Usul', 'Shai-Hulud', 'Muad\u2019Dib', 'Lisan al-Gaib'], bonne: 2 },
    { q: 'Qui joue l\u2019empereur Shaddam IV dans Dune\u00a0: Deuxième partie\u202f?', choix: ['Christopher Walken', 'Anthony Hopkins', 'Jeremy Irons', 'Ralph Fiennes'], bonne: 0 },
    { q: 'De quel roman de Frank Herbert s\u2019inspire Dune\u00a0: Troisième partie\u202f?', choix: ['Les Enfants de Dune', 'L\u2019Empereur-Dieu de Dune', 'Le Messie de Dune', 'La Maison des mères'], bonne: 2 },
  ] },
];
(function ajouterQuizPrets() {
  for (const pack of QUIZ_PRETS) {
    const cle = 'studioSeb:quiz:pret:' + pack.id;
    try { if (localStorage.getItem(cle)) continue; } catch (e) { return; }
    const place = MAX_QUESTIONS - banque.length;
    if (place < pack.questions.length) { toast(`Quiz « ${pack.cat} » prêt, mais la banque est pleine : retire ${pack.questions.length - place} question(s) puis recharge la page`); continue; }
    pack.questions.forEach((x, i) => banque.push({ id: pack.id.slice(0, 4) + i + rnd(3), q: x.q, choix: x.choix.slice(), bonne: x.bonne, duree: x.duree || 30, cat: pack.cat }));
    sauverBanque();
    try { localStorage.setItem(cle, '1'); } catch (e) { /* rien */ }
    toast(`${pack.questions.length} questions « ${pack.cat} » ajoutées à ton Quiz`);
    if (typeof afficherQuiz === 'function') afficherQuiz();
  }
  // les questions Dune déjà ajoutées passent de 20 s à 30 s (une seule fois ; tu peux ensuite régler chaque question)
  try {
    if (!localStorage.getItem('studioSeb:quiz:dune30')) {
      let n = 0;
      for (const q of banque) if (q.cat === 'Dune' && /^dune/.test(q.id) && q.duree === 20) { q.duree = 30; n++; }
      if (n) { sauverBanque(); if (typeof afficherQuiz === 'function') afficherQuiz(); }
      localStorage.setItem('studioSeb:quiz:dune30', '1');
    }
  } catch (e) { /* rien */ }
})();
