// Glossaire des mots-clés, résumé en français à partir des Règles complètes de Magic
// (section 702 « capacités mot-clé » et 701 « actions mot-clé »).
// Ces résumés simplifient : la référence reste le texte officiel
// https://magic.wizards.com/en/rules
// `en` doit correspondre au nom anglais renvoyé par Scryfall dans card.keywords.
// `fr` n'est rempli que lorsque le nom français officiel est sûr.

export const GLOSSARY = [
  // ------------------------------------------------ Évasion et combat
  { en: 'Flying', fr: 'Vol', kind: 'ability', text: 'Ne peut être bloquée que par des créatures qui ont le vol ou la portée.' },
  { en: 'Reach', fr: 'Portée', kind: 'ability', text: 'Peut bloquer les créatures qui ont le vol.' },
  { en: 'Menace', fr: 'Menace', kind: 'ability', text: 'Ne peut pas être bloquée, sauf par deux créatures ou plus.' },
  { en: 'Fear', fr: 'Peur', kind: 'ability', text: 'Ne peut être bloquée que par des créatures-artefacts et/ou des créatures noires.' },
  { en: 'Intimidate', fr: 'Intimidation', kind: 'ability', text: 'Ne peut être bloquée que par des créatures-artefacts et/ou des créatures qui partagent une couleur avec elle.' },
  { en: 'Shadow', fr: 'Ombre', kind: 'ability', text: 'Ne peut être bloquée que par des créatures avec l\u2019ombre, et ne peut bloquer que des créatures avec l\u2019ombre.' },
  { en: 'Landwalk', fr: 'Traversée de terrain', kind: 'ability', text: 'Ne peut pas être bloquée tant que le joueur défenseur contrôle un terrain du type indiqué (ex. traversée des forêts).' },
  { en: 'Horsemanship', fr: null, kind: 'ability', text: 'Ne peut être bloquée que par des créatures avec cette même capacité.' },
  { en: 'First strike', fr: 'Initiative', kind: 'ability', text: 'Inflige ses blessures de combat avant les créatures qui n\u2019ont ni l\u2019initiative ni la double initiative.' },
  { en: 'Double strike', fr: 'Double initiative', kind: 'ability', text: 'Inflige des blessures de combat deux fois : pendant l\u2019étape des blessures d\u2019initiative, puis pendant l\u2019étape normale.' },
  { en: 'Deathtouch', fr: 'Contact mortel', kind: 'ability', text: 'N\u2019importe quelle quantité de blessures qu\u2019elle inflige à une créature suffit à détruire cette créature.' },
  { en: 'Trample', fr: 'Piétinement', kind: 'ability', text: 'Quand elle attaque et est bloquée, les blessures au-delà de ce qui est mortel pour les bloqueurs peuvent être infligées au joueur ou au planeswalker attaqué.' },
  { en: 'Vigilance', fr: 'Vigilance', kind: 'ability', text: 'Attaquer ne la fait pas s\u2019engager.' },
  { en: 'Haste', fr: 'Célérité', kind: 'ability', text: 'Peut attaquer et utiliser des capacités avec {T} dès le tour où vous en prenez le contrôle.' },
  { en: 'Defender', fr: 'Défenseur', kind: 'ability', text: 'Ne peut pas attaquer.' },
  { en: 'Lifelink', fr: 'Lien de vie', kind: 'ability', text: 'Les blessures infligées par cette source vous font aussi gagner autant de points de vie.' },
  { en: 'Exalted', fr: 'Exaltation', kind: 'ability', text: 'À chaque fois qu\u2019une créature que vous contrôlez attaque seule, elle gagne +1/+1 jusqu\u2019à la fin du tour pour chaque occurrence d\u2019exaltation parmi vos permanents.' },
  { en: 'Annihilator', fr: 'Annihilateur', kind: 'ability', text: 'Annihilateur N : à chaque fois que cette créature attaque, le joueur défenseur sacrifie N permanents.' },
  { en: 'Mentor', fr: 'Mentor', kind: 'ability', text: 'À chaque fois qu\u2019elle attaque, mettez un marqueur +1/+1 sur une créature attaquante ciblée dont la force est inférieure à la sienne.' },
  { en: 'Prowess', fr: 'Prouesse', kind: 'ability', text: 'À chaque fois que vous lancez un sort non-créature, elle gagne +1/+1 jusqu\u2019à la fin du tour.' },

  // ------------------------------------------------ Protection
  { en: 'Hexproof', fr: 'Défense talismanique', kind: 'ability', text: 'Ne peut pas être la cible des sorts ou des capacités que vos adversaires contrôlent.' },
  { en: 'Shroud', fr: 'Linceul', kind: 'ability', text: 'Ne peut être la cible d\u2019aucun sort ni d\u2019aucune capacité, même les vôtres.' },
  { en: 'Ward', fr: 'Garde', kind: 'ability', text: 'Quand elle devient la cible d\u2019un sort ou d\u2019une capacité qu\u2019un adversaire contrôle, ce sort ou cette capacité est contrecarré à moins que son contrôleur ne paie le coût de garde.' },
  { en: 'Indestructible', fr: 'Indestructible', kind: 'ability', text: 'N\u2019est pas détruite par les blessures mortelles ni par les effets qui disent « détruisez ». Elle peut toujours être exilée, sacrifiée ou mourir d\u2019une endurance à 0.' },
  { en: 'Protection', fr: 'Protection', kind: 'ability', text: 'Protection contre une qualité (souvent une couleur) : elle ne peut pas être bloquée par, ni ciblée par, ni enchantée ou équipée par ce qui a cette qualité, et les blessures que ces sources lui infligeraient sont prévenues.' },
  { en: 'Phasing', fr: 'Phasage', kind: 'ability', text: 'Pendant votre étape de dégagement, elle quitte la phase si elle y est, ou y revient sinon. Hors phase, elle est considérée comme inexistante.' },

  // ------------------------------------------------ Coûts et lancement
  { en: 'Flash', fr: 'Flash', kind: 'ability', text: 'Vous pouvez la lancer à tout moment où vous pourriez lancer un éphémère.' },
  { en: 'Kicker', fr: 'Kicker', kind: 'ability', text: 'Coût supplémentaire facultatif payé au lancement ; s\u2019il est payé, le sort a un effet en plus ou amélioré.' },
  { en: 'Multikicker', fr: 'Multikicker', kind: 'ability', text: 'Comme le kicker, mais le coût supplémentaire peut être payé un nombre quelconque de fois.' },
  { en: 'Buyback', fr: 'Rachat', kind: 'ability', text: 'Coût supplémentaire facultatif : s\u2019il est payé, le sort retourne dans votre main au lieu d\u2019aller au cimetière en se résolvant.' },
  { en: 'Flashback', fr: 'Flashback', kind: 'ability', text: 'Vous pouvez lancer la carte depuis votre cimetière en payant son coût de flashback ; elle est ensuite exilée au lieu d\u2019aller ailleurs.' },
  { en: 'Cycling', fr: 'Recyclage', kind: 'ability', text: 'Payez le coût de recyclage et défaussez cette carte de votre main : piochez une carte.' },
  { en: 'Convoke', fr: 'Convocation', kind: 'ability', text: 'Chaque créature que vous engagez en lançant ce sort paie {1} ou un mana de la couleur de cette créature.' },
  { en: 'Delve', fr: null, kind: 'ability', text: 'Chaque carte que vous exilez de votre cimetière en lançant ce sort paie {1} de son coût.' },
  { en: 'Affinity', fr: 'Affinité', kind: 'ability', text: 'Ce sort coûte {1} de moins à lancer pour chaque permanent du type indiqué que vous contrôlez (ex. affinité pour les artefacts).' },
  { en: 'Improvise', fr: null, kind: 'ability', text: 'Chaque artefact que vous engagez en lançant ce sort paie {1} de son coût.' },
  { en: 'Emerge', fr: 'Émergence', kind: 'ability', text: 'Vous pouvez lancer le sort en sacrifiant une créature et en payant son coût d\u2019émergence, réduit de la valeur de mana de la créature sacrifiée.' },
  { en: 'Evoke', fr: 'Évocation', kind: 'ability', text: 'Vous pouvez lancer la carte pour son coût d\u2019évocation ; si vous le faites, elle est sacrifiée quand elle arrive sur le champ de bataille.' },
  { en: 'Overload', fr: 'Surcharge', kind: 'ability', text: 'Vous pouvez lancer le sort pour son coût de surcharge : le mot « cible » est alors remplacé par « chaque ».' },
  { en: 'Spectacle', fr: 'Spectacle', kind: 'ability', text: 'Vous pouvez lancer le sort pour son coût de spectacle si un adversaire a perdu des points de vie ce tour-ci.' },
  { en: 'Madness', fr: 'Folie', kind: 'ability', text: 'Si vous défaussez cette carte, vous pouvez l\u2019exiler au lieu de la mettre au cimetière, puis la lancer pour son coût de folie. Sinon, elle va au cimetière.' },
  { en: 'Miracle', fr: 'Miracle', kind: 'ability', text: 'Si c\u2019est la première carte que vous piochez ce tour-ci, vous pouvez la révéler et la lancer pour son coût de miracle.' },
  { en: 'Suspend', fr: 'Suspension', kind: 'ability', text: 'Au lieu de la lancer, payez le coût de suspension et exilez-la avec N marqueurs « temps ». À chacun de vos entretiens, retirez-en un ; quand le dernier est retiré, lancez-la sans payer son coût (une créature ainsi lancée a la célérité).' },
  { en: 'Foretell', fr: 'Présage', kind: 'ability', text: 'Pendant votre tour, payez {2} et exilez cette carte face cachée. Lors d\u2019un tour ultérieur, vous pouvez la lancer pour son coût de présage.' },
  { en: 'Escape', fr: 'Évasion', kind: 'ability', text: 'Vous pouvez lancer la carte depuis votre cimetière en payant son coût d\u2019évasion, qui inclut l\u2019exil d\u2019autres cartes de votre cimetière.' },
  { en: 'Rebound', fr: 'Rebond', kind: 'ability', text: 'Si vous l\u2019avez lancée depuis votre main, exilez-la en la résolvant ; à votre prochain entretien, vous pouvez la lancer depuis l\u2019exil sans payer son coût.' },
  { en: 'Cascade', fr: 'Cascade', kind: 'ability', text: 'Quand vous lancez ce sort, exilez les cartes du dessus de votre bibliothèque jusqu\u2019à exiler une carte non-terrain de valeur de mana inférieure. Vous pouvez la lancer sans payer son coût ; les cartes exilées restantes vont au-dessous dans un ordre aléatoire.' },
  { en: 'Storm', fr: 'Déluge', kind: 'ability', text: 'Quand vous lancez ce sort, copiez-le pour chaque autre sort lancé avant lui ce tour-ci. Vous pouvez choisir de nouvelles cibles pour les copies.' },
  { en: 'Blitz', fr: 'Blitz', kind: 'ability', text: 'Vous pouvez lancer la créature pour son coût de blitz : elle gagne la célérité et « Quand cette créature meurt, piochez une carte », et elle est sacrifiée au début de la prochaine étape de fin.' },
  { en: 'Bestow', fr: 'Grâce', kind: 'ability', text: 'Vous pouvez lancer cette créature-enchantement comme une Aura pour son coût de grâce, attachée à une créature. Si cette créature quitte le champ de bataille, l\u2019Aura redevient une créature.' },
  { en: 'Prototype', fr: 'Prototype', kind: 'ability', text: 'Vous pouvez lancer la carte pour son coût de prototype ; elle a alors la force, l\u2019endurance et la couleur indiquées par le prototype.' },
  { en: 'Mutate', fr: 'Mutation', kind: 'ability', text: 'Vous pouvez la lancer pour son coût de mutation en ciblant une créature non-Humain que vous possédez : elles fusionnent, la carte du dessus donne nom et caractéristiques, et la créature a toutes les capacités des cartes fusionnées.' },
  { en: 'Morph', fr: 'Mue', kind: 'ability', text: 'Vous pouvez la lancer face cachée comme une créature 2/2 sans nom pour {3}. Vous pouvez la retourner face visible à tout moment où vous avez la priorité en payant son coût de mue.' },
  { en: 'Companion', fr: 'Compagnon', kind: 'ability', text: 'Si votre deck de départ respecte la condition, vous pouvez choisir cette carte comme compagnon hors du jeu. Une fois par partie, au moment où vous pourriez lancer un rituel, payez {3} pour la mettre dans votre main.' },
  { en: 'Partner', fr: 'Partenaire', kind: 'ability', text: 'En Commander, vous pouvez avoir deux commandants s\u2019ils ont tous les deux partenaire.' },

  // ------------------------------------------------ Permanents
  { en: 'Equip', fr: 'Équipement', kind: 'ability', text: 'Payez le coût d\u2019équipement : attachez cet Équipement à une créature ciblée que vous contrôlez. Uniquement quand vous pourriez lancer un rituel.' },
  { en: 'Enchant', fr: 'Enchanter', kind: 'ability', text: 'Indique ce que cette Aura peut enchanter ; elle cible cet objet quand elle est lancée et est mise au cimetière s\u2019il n\u2019est plus valide.' },
  { en: 'Crew', fr: 'Équipage', kind: 'ability', text: 'Équipage N : engagez des créatures non-engagées que vous contrôlez d\u2019une force totale de N ou plus ; ce Véhicule devient une créature-artefact jusqu\u2019à la fin du tour.' },
  { en: 'Living weapon', fr: 'Arme vivante', kind: 'ability', text: 'Quand cet Équipement arrive sur le champ de bataille, créez un jeton de créature 0/0 noire Phyrexian et Germe, puis attachez-lui l\u2019Équipement.' },
  { en: 'Changeling', fr: 'Changelin', kind: 'ability', text: 'Cet objet a tous les types de créature, partout dans le jeu.' },
  { en: 'Persist', fr: 'Persistance', kind: 'ability', text: 'Quand elle meurt, si elle n\u2019avait pas de marqueur -1/-1, renvoyez-la sur le champ de bataille avec un marqueur -1/-1.' },
  { en: 'Undying', fr: null, kind: 'ability', text: 'Quand elle meurt, si elle n\u2019avait pas de marqueur +1/+1, renvoyez-la sur le champ de bataille avec un marqueur +1/+1.' },
  { en: 'Infect', fr: 'Infection', kind: 'ability', text: 'Inflige ses blessures aux créatures sous forme de marqueurs -1/-1 et aux joueurs sous forme de marqueurs « poison » (10 marqueurs poison = défaite).' },
  { en: 'Toxic', fr: 'Toxique', kind: 'ability', text: 'Toxique N : un joueur à qui cette créature inflige des blessures de combat reçoit aussi N marqueurs « poison ».' },
  { en: 'Wither', fr: 'Flétrissure', kind: 'ability', text: 'Inflige ses blessures aux créatures sous forme de marqueurs -1/-1.' },
  { en: 'Evolve', fr: 'Évolution', kind: 'ability', text: 'À chaque fois qu\u2019une créature arrive sous votre contrôle, si sa force ou son endurance est supérieure à celle de cette créature, mettez un marqueur +1/+1 sur cette dernière.' },
  { en: 'Riot', fr: 'Émeute', kind: 'ability', text: 'Elle arrive sur le champ de bataille au choix avec un marqueur +1/+1 ou avec la célérité.' },
  { en: 'Extort', fr: 'Extorsion', kind: 'ability', text: 'À chaque fois que vous lancez un sort, vous pouvez payer {W/B}. Si vous le faites, chaque adversaire perd 1 point de vie et vous gagnez autant de points de vie.' },
  { en: 'Unearth', fr: 'Exhumation', kind: 'ability', text: 'Payez le coût d\u2019exhumation : renvoyez-la du cimetière sur le champ de bataille avec la célérité. Elle est exilée au début de la prochaine étape de fin ou si elle devait quitter le champ de bataille. Seulement comme un rituel.' },
  { en: 'Embalm', fr: 'Embaumement', kind: 'ability', text: 'Exilez la carte de votre cimetière en payant ce coût : créez un jeton copie blanc, Zombie, sans coût de mana. Seulement comme un rituel.' },
  { en: 'Eternalize', fr: 'Éternisation', kind: 'ability', text: 'Exilez la carte de votre cimetière en payant ce coût : créez un jeton copie 4/4 noir, Zombie, sans coût de mana. Seulement comme un rituel.' },
  { en: 'Dredge', fr: 'Dragage', kind: 'ability', text: 'Dragage N : si vous deviez piocher une carte, vous pouvez à la place meuler N cartes et renvoyer cette carte de votre cimetière dans votre main (il faut au moins N cartes dans votre bibliothèque).' },
  { en: 'Echo', fr: 'Écho', kind: 'ability', text: 'Au début de votre entretien, si ce permanent est arrivé sous votre contrôle depuis votre dernier entretien, sacrifiez-le à moins de payer son coût d\u2019écho.' },
  { en: 'Cumulative upkeep', fr: 'Entretien cumulatif', kind: 'ability', text: 'Au début de votre entretien, mettez un marqueur « âge » dessus, puis sacrifiez-le à moins de payer le coût indiqué pour chaque marqueur « âge ».' },
  { en: 'Ninjutsu', fr: 'Ninjutsu', kind: 'ability', text: 'Payez le coût et renvoyez dans sa main une créature attaquante non bloquée que vous contrôlez : mettez cette carte de votre main sur le champ de bataille, engagée et attaquante.' },

  // ------------------------------------------------ Actions mot-clé
  { en: 'Scry', fr: 'Regard', kind: 'action', text: 'Regard N : regardez les N cartes du dessus de votre bibliothèque, mettez-en autant que vous voulez au-dessous et le reste au-dessus dans l\u2019ordre de votre choix.' },
  { en: 'Surveil', fr: 'Surveiller', kind: 'action', text: 'Surveiller N : regardez les N cartes du dessus de votre bibliothèque, mettez-en autant que vous voulez dans votre cimetière et le reste au-dessus dans l\u2019ordre de votre choix.' },
  { en: 'Mill', fr: 'Meuler', kind: 'action', text: 'Meuler N : mettez les N cartes du dessus de votre bibliothèque dans votre cimetière.' },
  { en: 'Proliferate', fr: 'Proliférer', kind: 'action', text: 'Choisissez autant de permanents et/ou de joueurs que vous voulez, puis donnez à chacun un marqueur supplémentaire de chaque type qu\u2019il a déjà.' },
  { en: 'Fight', fr: 'Se battre', kind: 'action', text: 'Deux créatures se battent : chacune inflige à l\u2019autre des blessures égales à sa force.' },
  { en: 'Investigate', fr: 'Enquêter', kind: 'action', text: 'Créez un jeton Indice : artefact avec « {2}, sacrifiez cet artefact : piochez une carte. »' },
  { en: 'Explore', fr: 'Explorer', kind: 'action', text: 'Révélez la carte du dessus de votre bibliothèque. Si c\u2019est un terrain, mettez-le dans votre main ; sinon, mettez un marqueur +1/+1 sur la créature qui explore, puis vous pouvez mettre la carte révélée dans votre cimetière.' },
  { en: 'Populate', fr: 'Peupler', kind: 'action', text: 'Créez un jeton qui est une copie d\u2019un jeton de créature que vous contrôlez.' },
  { en: 'Transform', fr: 'Transformer', kind: 'action', text: 'Retournez un permanent recto verso sur son autre face.' },
  { en: 'Connive', fr: null, kind: 'action', text: 'Piochez une carte, puis défaussez une carte. Si vous avez défaussé une carte non-terrain, mettez un marqueur +1/+1 sur la créature qui complote.' },

  // ------------------------------------------------ Mots de capacité (sans règle propre)
  { en: 'Landfall', fr: 'Accostage', kind: 'word', text: 'Mot de capacité : l\u2019effet se déclenche quand un terrain arrive sur le champ de bataille sous votre contrôle.' },
  { en: 'Threshold', fr: 'Seuil', kind: 'word', text: 'Mot de capacité : l\u2019effet s\u2019applique tant que sept cartes ou plus sont dans votre cimetière.' },
  { en: 'Metalcraft', fr: 'Métallurgie', kind: 'word', text: 'Mot de capacité : l\u2019effet s\u2019applique tant que vous contrôlez trois artefacts ou plus.' },
  { en: 'Morbid', fr: 'Morbide', kind: 'word', text: 'Mot de capacité : l\u2019effet s\u2019applique si une créature est morte ce tour-ci.' },
  { en: 'Delirium', fr: 'Délire', kind: 'word', text: 'Mot de capacité : l\u2019effet s\u2019applique s\u2019il y a quatre types de cartes ou plus parmi les cartes de votre cimetière.' },
  { en: 'Raid', fr: 'Raid', kind: 'word', text: 'Mot de capacité : l\u2019effet s\u2019applique si vous avez attaqué ce tour-ci.' },
  { en: 'Heroic', fr: 'Héroïque', kind: 'word', text: 'Mot de capacité : se déclenche à chaque fois que vous lancez un sort qui cible cette créature.' },
  { en: 'Constellation', fr: 'Constellation', kind: 'word', text: 'Mot de capacité : se déclenche à chaque fois qu\u2019un enchantement arrive sur le champ de bataille sous votre contrôle.' },
];

const KIND_LABEL = { ability: 'Capacité mot-clé', action: 'Action mot-clé', word: 'Mot de capacité' };
export const kindLabel = (k) => KIND_LABEL[k] || k;

const byName = new Map(GLOSSARY.map((g) => [g.en.toLowerCase(), g]));

export function findKeyword(name) {
  const n = String(name).toLowerCase();
  if (byName.has(n)) return byName.get(n);
  if (/walk$/.test(n) && n !== 'landwalk') return byName.get('landwalk'); // Forestwalk, Islandwalk…
  return null;
}
