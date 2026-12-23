# Arch Linux : ce à quoi vous vous engagez

> Objectifs : dire ce qu'est une distribution en « rolling release » et ce qu'elle exige de vous, expliquer à quoi servent les outils de paquets d'Arch, et savoir quoi lire avant de mettre à jour.

Arch Linux n'est pas plus difficile que d'autres distributions parce qu'elle cacherait les commandes ; elle est différente parce qu'elle vous laisse les décisions. Sa page « About » la décrit comme un système de base minimal que vous complétez vous-même. Ce chapitre porte sur ce marché, avant que vous n'installiez quoi que ce soit.

## Ce que le projet dit de lui-même

La page « About » indique que le développement « se concentre sur la simplicité, le minimalisme et l'élégance du code ». Concrètement, cela signifie un système de base réduit et aucune hypothèse sur ce que vous voulez par-dessus. Deux conséquences en découlent :

- **Vous configurez le système vous-même.** La page précise que la plupart des réglages se font depuis le shell, en modifiant de simples fichiers texte, et que des outils de configuration graphiques ne sont pas fournis officiellement. Tout ce que vous avez appris sur le shell, les permissions et le texte dans le cours Linux fundamentals est ici votre méthode de travail.
- **Vous choisissez les composants.** Un bureau, un chargeur d'amorçage, un gestionnaire de réseau : aucun n'est imposé. C'est cette liberté qui donne son titre au cours, et la raison pour laquelle l'installation se fait à la main une fois.

## Une distribution en rolling release

La plupart des distributions publient des versions numérotées et vous passez de l'une à l'autre. Arch fonctionne en **rolling release** (distribution à publication continue) : selon les mots de la page « About », elle « permet une installation unique et des mises à jour logicielles perpétuelles ». Vous installez une fois, puis vous continuez à mettre à jour ; il n'y a pas de version vers laquelle migrer. L'avantage est que les logiciels restent récents. Le prix est que les changements arrivent en continu, et que certains exigent une action de votre part.

C'est pourquoi Arch tient une page d'**actualités** (news) pour ses annonces. Ses archives contenaient 704 entrées au 16 décembre 2026, et certains titres montrent ce qu'une mise à jour peut vous demander (les titres sont cités tels quels, en anglais) :

- 22 septembre 2026 : « Mkinitcpio >=42 requires manual intervention for TPM2-based unlocking of LUKS devices ».
- 21 juin 2025 : « linux-firmware >= 20250613.12fe085f-5 upgrade requires manual intervention ».
- 14 septembre 2024 : « Manual intervention for pacman 7.0.0 and local repositories required ».

Ces titres disent qu'une mise à jour demande une action manuelle ; ce sont les articles eux-mêmes qui disent laquelle. L'habitude à retenir est de lire les actualités avant une grosse mise à jour, pas après que quelque chose a cessé de démarrer. La même page porte aussi des avis de sécurité, par exemple les articles du 21 octobre 2026 qui demandent de mettre à jour `php` pour empêcher une exécution de code à distance et `ca-certificates-mozilla` pour empêcher des attaques de l'homme du milieu. Une rolling release reçoit ces correctifs rapidement, à condition que vous mettiez réellement à jour.

## Les paquets : binaires et depuis les sources

Arch utilise son propre gestionnaire de paquets, `pacman`, qui travaille avec des paquets binaires et un système de construction. À côté des dépôts officiels existe l'**Arch User Repository** (AUR). Sa page « About » dit qu'il contient plus de 49 000 scripts de construction (chiffre du 15 décembre 2026), que vous exécutez avec `makepkg` pour compiler un paquet installable à partir des sources. Ces scripts sont écrits par des utilisateurs : en lire un avant de le construire fait partie du travail, et le chapitre 12 vous apprend comment. Le chapitre 9 couvre `pacman` en profondeur.

## Ce que cela exige de vous

- Lire avant d'agir : le wiki, les pages de manuel, les actualités.
- Garder un système que vous savez expliquer. Si vous ne pouvez pas dire pourquoi un paquet est installé, cherchez-le.
- Mettre à jour régulièrement et lire ce que la mise à jour vous dit.
- Accepter qu'une erreur soit à vous de la réparer, et apprendre les outils de récupération (chapitre 13).

Rien de tout cela n'est une raison d'éviter Arch. C'est la raison pour laquelle ce cours avance lentement : chaque notion est présentée avant la commande qui l'utilise.

## Pratique : lire les actualités

```text
Ouvrez https://archlinux.org/news/ dans un navigateur.
1. Notez les trois titres les plus récents et leurs dates.
2. Trouvez deux titres qui contiennent « manual intervention » ou « requires ».
3. Ouvrez-en un et écrivez une phrase : qu'auriez-vous dû faire ?
```

Ce chapitre n'a besoin d'aucune machine. Le but est de faire de la page d'actualités un endroit que vous savez lire.

## Sur le terrain : votre chemin de mise à jour fait partie de votre surface d'attaque

Pour celles et ceux qui défendent des systèmes, la question n'est jamais seulement « existe-t-il un correctif » mais « en combien de temps arrive-t-il sur mes machines, et que casse-t-il en arrivant ». Une rolling release raccourcit le premier délai et vous confie le travail. Notez vos réponses pour la machine virtuelle que vous allez construire, et pour tout système dont vous avez la charge :

```text
Release model: rolling / fixed releases
Where I read update announcements:
How often I upgrade:
What I do before a large upgrade:
```

Conservez les réponses dans vos notes. Dans le cours, vous les ajouterez au `machine-card.txt` de la machine virtuelle Arch.

## Points clés : ce à quoi vous vous engagez

- Arch vous donne une base minimale et vous demande de la configurer avec des fichiers texte ; c'est le principe, pas un défaut.
- Une rolling release signifie une seule installation et des mises à jour continues, sans saut de version.
- Certaines mises à jour exigent une intervention manuelle ; les actualités d'Arch disent lesquelles, donc lisez-les d'abord.
- `pacman` gère les paquets binaires ; l'AUR contient des scripts de construction écrits par des utilisateurs, à lire avant de construire.
- Ce cours explique chaque étape avant que vous ne l'exécutiez.

```quiz
Que signifie « rolling release » pour une installation d'Arch ?
- [ ] Vous passez à une nouvelle version numérotée tous les six mois
- [x] Vous installez une fois et continuez à mettre à jour, sans version vers laquelle migrer
- [ ] Le système se met à jour tout seul sans vous demander
> La page « About » décrit la rolling release comme un système qui permet une installation unique et des mises à jour logicielles perpétuelles. Les mises à jour restent lancées par vous.
```

```quiz
Pourquoi lire les actualités d'Arch avant une grosse mise à jour ?
- [ ] Parce que pacman refuse de s'exécuter sinon
- [x] Parce que certaines mises à jour exigent une intervention manuelle, et que les actualités disent lesquelles
- [ ] Parce que les actualités listent chaque paquet modifié
> Des titres comme « requires manual intervention » annoncent des mises à jour qui demandent une action de votre part. Les actualités ne sont pas une liste de tous les changements.
```

```quiz
Qu'est-ce que l'Arch User Repository ?
- [ ] Le dépôt binaire officiel
- [x] Un ensemble de scripts de construction, écrits par des utilisateurs, que vous exécutez avec makepkg pour construire des paquets depuis les sources
- [ ] Une boutique de logiciels graphique
> La page « About » décrit l'AUR comme des scripts de construction qui compilent des paquets installables depuis les sources. Comme ce sont des utilisateurs qui les écrivent, vous les lisez avant de construire.
```

```quiz
Comment la plupart d'un système Arch est-elle configurée ?
- [ ] Avec un outil de réglages graphique officiel
- [x] Depuis le shell, en modifiant de simples fichiers texte
- [ ] Par un installateur qui décide à votre place
> La page « About » dit que la plupart des réglages se font depuis le shell en modifiant de simples fichiers texte, et que les outils de configuration graphiques ne sont pas fournis officiellement.
```

```flashcard
Qu'est-ce qu'une rolling release ?
---
Un système que vous installez une fois et que vous mettez à jour en continu : il n'y a pas de nouvelle version numérotée vers laquelle migrer, et les logiciels restent récents.
```

```flashcard
Qu'est-ce que l'AUR, et que devez-vous faire avant d'utiliser un de ses paquets ?
---
L'Arch User Repository est un ensemble de scripts de construction écrits par des utilisateurs, qui compilent des paquets depuis les sources avec makepkg. Lisez le script avant de le construire.
```

```explain
Avec vos propres mots : à quoi vous engagez-vous en choisissant une rolling release avec une base minimale ?
---
J'accepte que le système soit à moi de le maintenir : je le configure avec des fichiers texte, je choisis ce qui est installé et je dois mettre à jour souvent. En échange, les logiciels restent récents et rien n'est imposé. Comme certaines mises à jour demandent des étapes manuelles, je m'engage à lire les actualités avant de mettre à jour et à apprendre à récupérer un système qui ne démarre plus.
```

```resources
- title: About Arch Linux
  url: https://archlinux.org/about/
  source: other
  kind: reference
  why: Le résumé du projet par lui-même : simplicité et minimalisme, la rolling release, pacman, l'AUR et l'attente que vous configuriez le système avec des fichiers texte. Deux minutes de lecture. (En anglais.)
  checked: 2026-12-15
- title: Arch Linux news
  url: https://archlinux.org/news/
  source: other
  kind: reference
  why: Les annonces à lire avant de mettre à jour, y compris les articles marqués « requires manual intervention » et les correctifs de sécurité. Mettez-la en favori. (En anglais.)
  checked: 2026-12-16
- title: Linux From Scratch
  url: https://linuxfromscratch.org/lfs/
  source: other
  kind: detour
  why: La logique du « construisez-le vous-même » poussée jusqu'au bout : un livre qui construit un système entier depuis les sources, pour que rien ne soit une boîte noire. Vous n'en avez pas besoin pour ce cours ; parcourez son introduction pour voir jusqu'où va l'idée. (En anglais.)
  checked: 2026-12-15
```
