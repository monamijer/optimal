# Ce qui s'exécute : processus, signaux et services

> Objectifs : lister et inspecter des processus, contrôler les tâches au premier plan et en arrière-plan, envoyer le bon signal, et expliquer ce qu'est un service et une unité systemd.

## Un processus est un programme en cours d'exécution

Un **processus** est un programme qui s'exécute. Le noyau donne à chacun un **identifiant de processus** (PID), et enregistre son **parent** (PPID), le processus qui l'a lancé. Votre shell est un processus, et chaque commande que vous tapez devient son enfant. Le processus 1 est le premier démarré au boot, l'ancêtre de tous les autres. Les informations sur chaque processus sont exposées sous `/proc/PID`, que vous avez rencontré dans le chapitre sur l'arborescence.

`ps` donne **un instantané des processus actuels** ; pour des mises à jour en direct, la page de manuel elle-même renvoie à `top`. Il a deux styles d'options : le style UNIX avec des tirets (`ps -ef`) et le style BSD sans (`ps aux`). La page recommande de ne pas les mélanger, évitez donc `ps -aux`.

```text
$ ps -ef | head -n 1
UID        PID  PPID  C STIME TTY          TIME CMD
$ ps -o pid,ppid,stat,args -p 468
  PID  PPID STAT COMMAND
  468   466 S    sleep 300
```

La colonne **STAT** donne l'état : `R` en cours d'exécution ou prêt, `S` endormi en attendant un événement, `D` sommeil non interruptible (en général une attente d'entrée ou de sortie), `T` arrêté par un signal de contrôle de tâche, et `Z` un **zombie** : un processus terminé mais pas encore récupéré par son parent. D'autres lettres peuvent suivre la première.

## Premier plan, arrière-plan et tâches

Une commande s'exécute normalement au **premier plan** et garde le terminal. Ajoutez `&` pour la lancer en **arrière-plan** et récupérer l'invite. `jobs` liste les tâches de votre shell, `fg` en ramène une au premier plan et `bg` laisse une tâche arrêtée continuer en arrière-plan. **Ctrl+Z** arrête la tâche au premier plan, et **Ctrl+C** l'interrompt.

```text
$ sleep 300 &
[1] 468
$ jobs
[1]+  Running                 sleep 300 &
```

## Les signaux

Un **signal** est un court message que le noyau ou un autre processus envoie à un processus. Un programme peut installer un **gestionnaire**, une fonction qui s'exécute à l'arrivée du signal ; sinon, l'action par défaut s'applique. La page signal(7) les énumère. Voici ceux à connaître (numéros comme sur x86) :

| Signal | Numéro | Action par défaut | Signification |
|---|---|---|---|
| SIGHUP | 1 | terminer | déconnexion détectée sur le terminal de contrôle |
| SIGINT | 2 | terminer | interruption depuis le clavier (Ctrl+C) |
| SIGQUIT | 3 | terminer et produire un fichier core | quitter depuis le clavier |
| SIGKILL | 9 | terminer | signal de destruction |
| SIGTERM | 15 | terminer | signal de terminaison |
| SIGCONT | 18 | continuer | continuer si arrêté |
| SIGSTOP | 19 | arrêter | arrêter le processus |
| SIGTSTP | 20 | arrêter | arrêt saisi au terminal (Ctrl+Z) |

**SIGKILL et SIGSTOP ne peuvent être ni interceptés, ni bloqués, ni ignorés.** C'est la différence qui compte : `kill PID` envoie SIGTERM, qu'un programme peut intercepter pour sauvegarder son travail et se terminer proprement ; `kill -9 PID` envoie SIGKILL, que le noyau impose sans laisser au programme la moindre chance de nettoyer. Essayez donc d'abord `kill` simple et gardez `-9` pour un processus qui ne répond pas. Dans le shell, un processus terminé par le signal *n* rapporte le code de sortie 128+*n* : 143 pour SIGTERM, 137 pour SIGKILL.

Vous ne pouvez envoyer des signaux qu'à vos propres processus, sauf si vous êtes l'administrateur, car ce sont les identifiants d'utilisateur qui régissent les permissions sur les signaux.

Un **zombie** ne peut pas être tué : il est déjà mort. Il ne garde qu'une entrée de table jusqu'à ce que son parent récupère son code de sortie. Le remède est de faire en sorte que le parent le récupère, ou de terminer le parent pour que le processus init adopte le zombie et le récupère.

## Services et systemd

Un **service**, ou **démon**, est un processus qui s'exécute en arrière-plan pour fournir quelque chose : un serveur de connexion, un ordonnanceur, un gestionnaire de réseau. Sur la plupart des distributions actuelles, dont Arch Linux, **systemd** les démarre et les supervise. La page systemd(1) l'appelle « a system and service manager » et, lorsqu'il tourne comme processus 1, c'est le système d'init qui démarre les services de l'espace utilisateur.

systemd organise son travail en **unités**. Un service en est un type ; la page en liste onze, parmi lesquels service, socket, target, timer, mount, device et swap. La plupart des unités sont définies dans des **fichiers d'unité**, et les unités portent le nom de leurs fichiers, par exemple `systemd-journald.service`. Une **target** regroupe des unités ou marque un point de synchronisation pendant le démarrage ; au boot, systemd active `default.target`, en général un alias de `multi-user.target` ou de `graphical.target`.

Vous les examinez avec `systemctl` et lisez leurs journaux avec `journalctl` :

```text
$ systemctl status systemd-journald.service
$ systemctl list-units --type=service
$ journalctl -u systemd-journald.service
```

Ces commandes demandent une machine qui fait tourner systemd, comme une machine virtuelle, et leur sortie dépend de votre système, elle n'est donc pas montrée ici. Le cours Arch Linux revient en détail sur les unités, les timers et le journal.

## Sur le terrain : le tri des processus

Quand quelqu'un demande « tourne-t-il quelque chose d'étrange sur cette machine ? », on liste les processus avec leurs propriétaires et leurs parents, puis on pose trois questions sur chacun de ceux qu'on ne connaît pas : qui le lance, qui l'a démarré, et où est son programme ? Exercez-vous sur un processus inoffensif :

```text
$ sleep 300 &
$ ps -eo pid,ppid,user,stat,args --forest | head -n 4
$ ls -l /proc/$!/exe
lrwxrwxrwx ... /proc/468/exe -> /usr/bin/sleep
$ kill $!
$ wait $!; echo "status: $?"
status: 143
```

`--forest` dessine la relation parent-enfant sous forme d'arbre, `/proc/PID/exe` est un lien vers le fichier du programme que le processus exécute, et `$!` est le PID de la dernière tâche en arrière-plan. Le code de sortie 143 vaut 128 + 15 : la preuve que le processus s'est terminé sur SIGTERM. Ne lancez ceci que sur votre propre machine. Ajoutez à votre `machine-card.txt` la sortie de `ps -eo pid,user,args --sort=user | head`.

## À retenir : les processus

- Un processus a un PID et un parent PPID ; `ps` prend un instantané et `top` est en direct.
- Lettres de STAT : R en cours, S endormi, D non interruptible, T arrêté, Z zombie.
- `&`, `jobs`, `fg`, `bg`, Ctrl+Z et Ctrl+C contrôlent les tâches dans le shell.
- `kill` envoie SIGTERM (15) par défaut ; SIGKILL (9) ne peut être ni intercepté ni ignoré, gardez-le donc en dernier recours.
- Un shell rapporte 128+signal comme code de sortie d'un processus terminé par un signal.
- Un service est un processus d'arrière-plan ; systemd les gère sous forme d'unités (services, sockets, timers, targets) définies dans des fichiers d'unité.

```quiz
Pourquoi essayer `kill PID` avant `kill -9 PID` ?
- [ ] Parce que `kill -9` ne fonctionne que pour l'administrateur
- [x] Parce que SIGTERM peut être intercepté, donc le programme peut sauvegarder son travail et se terminer proprement, alors que SIGKILL ne peut pas l'être
- [ ] Parce que `kill PID` est le signal le plus fort
> SIGKILL est imposé par le noyau et ne peut être ni intercepté, ni bloqué, ni ignoré, donc le programme n'a aucune chance de nettoyer.
```

```quiz
Que signifie la lettre Z dans la colonne STAT de `ps` ?
- [ ] Le processus dort
- [x] Le processus est terminé mais son parent n'a pas encore récupéré son code de sortie
- [ ] Le processus est arrêté par Ctrl+Z
> Un zombie ne garde qu'une entrée dans la table des processus. Il ne peut pas être tué ; le parent doit le récupérer, ou se terminer pour que init le fasse.
```

```quiz
Quelle touche envoie SIGINT à la tâche au premier plan ?
- [ ] Ctrl+Z
- [x] Ctrl+C
- [ ] Ctrl+D
> Ctrl+C envoie SIGINT, l'interruption depuis le clavier. Ctrl+Z envoie SIGTSTP pour arrêter la tâche, et Ctrl+D termine la saisie.
```

```quiz
Une tâche en arrière-plan s'est terminée avec le code de sortie 137 du shell. Qu'est-ce que cela vous apprend ?
- [ ] Elle a manqué de mémoire par conception
- [x] Elle a été terminée par le signal 9, SIGKILL (128 + 9)
- [ ] Elle s'est terminée normalement après 137 secondes
> Les shells rapportent 128 plus le numéro du signal pour un processus qu'un signal a terminé : 143 pour SIGTERM, 137 pour SIGKILL.
```

```flashcard
Quels sont les deux signaux qu'un programme ne peut ni intercepter, ni bloquer, ni ignorer ?
---
SIGKILL (9) et SIGSTOP (19).
```

```flashcard
Qu'est-ce qu'une unité systemd ?
---
Un objet que systemd gère, comme un service, un socket, un timer, un montage ou une target. La plupart des unités sont définies dans des fichiers d'unité et portent leur nom, par exemple `systemd-journald.service`.
```

```explain
Avec vos propres mots : quelle est la différence entre un programme, un processus et un service ?
---
Un programme est un fichier sur le disque. Un processus en est une instance en cours d'exécution, avec un PID, un parent et un propriétaire, et le même programme peut tourner sous forme de plusieurs processus. Un service est un processus, ou un groupe de processus, qui s'exécute en arrière-plan pour fournir quelque chose dans la durée ; sur la plupart des systèmes, systemd le démarre, le supervise et le décrit comme une unité.
```

```resources
- title: ps(1), report a snapshot of the current processes
  url: https://man7.org/linux/man-pages/man1/ps.1.html
  source: manpage
  kind: reference
  why: Les codes d'état, la différence entre les styles d'options UNIX et BSD, et les colonnes de sortie ; gardez-la ouverte pendant que vous vous exercez. (En anglais.)
  checked: 2026-12-14
- title: signal(7), overview of signals
  url: https://man7.org/linux/man-pages/man7/signal.7.html
  source: manpage
  kind: reference
  why: La liste complète des signaux avec leurs numéros et actions par défaut, et la phrase qui dit que SIGKILL et SIGSTOP ne peuvent être ni interceptés, ni bloqués, ni ignorés. (En anglais.)
  checked: 2026-12-14
- title: systemd(1)
  url: https://man7.org/linux/man-pages/man1/systemd.1.html
  source: manpage
  kind: reference
  why: Ce qu'est systemd, les types d'unités et ce qu'est une target ; lisez maintenant ses premières sections et le reste quand vous rencontrerez votre premier fichier d'unité. (En anglais.)
  checked: 2026-12-14
- title: Zombie process
  url: https://en.wikipedia.org/wiki/Zombie_process
  source: wikipedia
  kind: detour
  why: Pourquoi un processus terminé reste dans la table, comment il en est retiré, et pourquoi `kill` n'a aucun effet sur lui ; une petite visite du fonctionnement des parents et des enfants. (En anglais.)
  checked: 2026-12-14
```
