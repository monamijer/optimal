# Fonts and themes: how text and widgets get their look

> Objectives: say which part of the system decides how text is drawn and which decides how buttons are drawn; install a font for one user and ask fontconfig what it will use; write fontconfig rules that actually take effect; set a GTK or Qt look from files and variables
>
> Snapshot: written against the ArchWiki Font configuration page (last edited 28 May 2026), Fonts page (27 October 2026), GTK page (26 October 2026) and Qt page (22 October 2026), read from a saved copy of the wiki on 19 December 2026. The fontconfig behaviour was tested with fontconfig 2.15.0 on a Debian-based machine, not on Arch, and that machine had an extra system file that changed its default rendering, so only the changes the rules made were compared, never the defaults. GTK and Qt behaviour was not run: it comes from the wiki. The live pages win.

Chapter 12 ended with a window manager that draws borders and nothing else. Everything inside the windows, from the shape of the letters to the colour of a button, is decided by the programs themselves, through two separate systems. This chapter names them, shows how to ask each one what it is doing, and explains why a change to one does not touch the other.

## Two systems, two sets of files

- **Text** is drawn with fonts chosen by **fontconfig** and rasterised by FreeType. Fontconfig is a library that gives applications a list of fonts and the rules for how they are rendered; FreeType draws them according to those rules.
- **Widgets** (buttons, menus, scrollbars) are drawn by the toolkit the program was built with, mostly **GTK** or **Qt**, as chapter 11 introduced. Each toolkit has its own theme, its own settings file and its own variables.

Both are programs reading files, so everything here belongs in the repository from chapter 13. And there is a reason a bare window manager looks plain: the wiki's GTK page says most desktop environments manage these settings for you through a settings tool, using the XSettings mechanism. A window manager without one leaves the files and variables as the only way.

## Fonts: what they are and where they live

The Fonts page splits fonts into two families. **Bitmap** fonts store a pixel picture of each glyph at each size. **Outline** fonts store curves that scale to any size, and they are what you use on a desktop: TrueType and OpenType, with the extensions `ttf` and `otf`. The page adds that PSF, the format the kernel uses for console fonts, is not supported by Xorg.

Fontconfig scans fixed directories, recursively. The wiki lists `/usr/share/fonts/` and `~/.local/share/fonts`, with `~/.fonts/` deprecated. You can see what it knows with `fc-list`, and what a file contains with `fc-query`.

Tested, in a throwaway home directory:

- A font file copied into `~/.local/share/fonts/demo/` showed up in `fc-list` straight away, with no `fc-cache` run. The wiki says refreshing the cache is usually unnecessary because software that uses the library does it.
- `fc-query -f '%{family[0]}\n' file` printed the family name (`DejaVu Serif`), which is the name you use in rules.
- On this version the deprecated `~/.fonts/` was still scanned. Do not rely on that.

Three ways to install a font, in the wiki's order of preference:

1. **A package** (`pacman`), or one you build yourself: the package manager can then update and remove it, and the wiki says to give pacman that ability.
2. **A user directory**, `~/.local/share/fonts/`, one folder per font for clarity. Fine when only you run graphical programs.
3. **`/usr/local/share/fonts/`** for all users. The wiki says `/usr/share/fonts/` belongs to the package manager and should not be modified by hand, and that font files need at least mode `444`, directories `555`.

## Asking fontconfig what it will do

Two commands answer almost every question:

- `fc-list` lists what is installed, and can filter: `fc-list :lang=ar` for a language, `fc-list :charset=2B9D` for one Unicode character. Tested: both ran, with 14 and 7 files on the test machine.
- `fc-match` answers "what would an application get if it asked for this?". It resolves the generic names too.

Tested on the test machine, `fc-match` gave `DejaVu Serif` for `serif`, `Inter` for `sans-serif` and `DejaVu Sans Mono` for `monospace`. The wiki gives DejaVu Sans as its example for the sans family. Nothing is wrong: the generic names are aliases, and what they stand for depends on what is installed and on the rules in force. Do not assume; ask.

For the full picture use `fc-match --verbose sans-serif`, which prints every property the match will carry, including `hintstyle` and `rgba`. The wiki notes that the numbers are explained in fonts-conf(5); in the test, `hintstyle` read 0, 1, 2 and 3 after rules set none, slight, medium and full, which is the wiki's reading (`3` is `hintfull`).

## Writing rules that take effect

Fontconfig is configured in XML, documented in fonts-conf(5). The user file is `$XDG_CONFIG_HOME/fontconfig/fonts.conf`, and the user directory is `$XDG_CONFIG_HOME/fontconfig/conf.d/`. The central file `/etc/fonts/fonts.conf` is replaced by updates and must not be edited. The wiki says the `50-user.conf` preset must be enabled for user files to be read; on the test machine `fc-conflist` showed it enabled. Chapter 13's lesson returns: the old `~/.fonts.conf` and `~/.fontconfig` paths are deprecated in favour of the XDG ones.

A minimal file, with the header the wiki gives:

```text
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <!-- rules go here -->
</fontconfig>
```

Most of the questions people ask are about **order**, and the tests answered them:

- **File names.** Fontconfig reads files in a `conf.d` directory in sorted order, and only those whose names start with a digit and end in `.conf`; the manual page says so. Tested: a rule in `zz.conf` had no effect, and the same rule in `90-zz.conf` did.
- **Later wins.** With `20-a.conf` setting `hintfull` and `80-b.conf` setting `hintnone`, the result was none; swapped, it was full. A rule that assigns a value replaces what an earlier one set.
- **`fonts.conf` after `conf.d`.** In the user directory, `fonts.conf` beat a `conf.d` file whatever the number of that file (a `90-` file set full, `fonts.conf` set slight, and the result was slight).
- **Position, not authorship.** The wiki has a paragraph saying user rules usually beat rules in higher-numbered files, and a banner on it saying the real behaviour seems different. In a test that put one more rule after the whole stock configuration, which includes your user files, that later rule won. What decides is where in the load order a rule sits. Any package that ships a file numbered above `50-user.conf` can override you for the fonts it names; on the test machine one such file existed. The wiki's advice is the right one: do not reason about it, query it with `fc-match --verbose`.
- **Presets append.** The wiki says presets in `/usr/share/fontconfig/conf.avail` can be enabled with a symlink, per user or globally, and that they override matching settings. The preset file itself says it uses `append`, so that "most clients would take a look at the first place only". Tested: a user symlink to the `bgr` preset added a second `rgba` value and left the first one in effect. If a preset seems to do nothing, a value set earlier is the reason.

The rendering knobs the wiki describes, each of which is a property you assign in a `match target="font"` rule:

| Property | What it does | The wiki's default or note |
| --- | --- | --- |
| `antialias` | smooths glyph edges | on |
| `hinting` and `hintstyle` | align glyph outlines to the pixel grid: `hintnone`, `hintslight`, `hintmedium`, `hintfull` | hinting on, `hintslight` by default; applications may override it |
| `autohint` | ignores the font's own hints and computes new ones | little reason to use it unless the font's hints are broken or missing |
| `rgba` | the order of the red, green and blue parts of each pixel: `rgb`, `bgr`, `vrgb`, `vbgr`, `none` | must match your panel; use `none` for unusual layouts such as Pentile |
| `lcdfilter` | reduces colour fringes when subpixel rendering is on | `lcddefault` works for most people |

Why does `rgba` matter? Subpixel rendering raises the sharpness of text by using the separate colour stripes inside each pixel, and Wikipedia's page, in the detour, says that with the wrong layout the result is worse than no subpixel rendering at all. FreeType has two such methods, Harmony and a ClearType-style one. The wiki says Arch's package enables the ClearType-style one and recommends an LCD filter with it, while Wikipedia says upstream's default is Harmony, so the default depends on the package you installed. Check, rather than assume.

## Substituting and falling back

Two forms replace one font by another, and the wiki shows both. An `<alias>` with `<prefer>` puts families before the requested one. A `<match target="pattern">` rule tests a family and edits it. Tested with a family name that does not exist:

- `fc-match "Made Up Family"` gave the default font; after an alias that preferred `DejaVu Serif`, it gave `DejaVu Serif`.
- The same alias for `Helvetica` changed **nothing**: the answer stayed a metric-compatible font (`TeX Gyre Heros`). The most likely reason, consistent with the next step, is that the system's own substitution for Helvetica is a stronger match than a weakly bound alias.
- Adding `binding="same"` to the alias, or using the `match` form with `binding="same"` as the wiki's example does, made `fc-match Helvetica` return `DejaVu Serif`.

That is the failure to recognise: a rule that is correct, loaded, and ignored. `fc-match` shows it in one line, which is why you test every rule with it.

Fallback works per character. When the chosen font has no glyph, fontconfig tries the next family. The wiki shows ordering the fallbacks by preferring a Latin font and then a font for another script in the `serif`, `sans-serif` or `monospace` alias, and checking with `fc-match --all serif | head`. One more tip there: with a Chinese locale, the wiki says to set `FC_LANG`, or English text may be drawn in the Chinese font too.

## Programs that ignore fontconfig

Some programs do not read fontconfig. The wiki's example is URxvt, which reads X resources: `Xft.hinting`, `Xft.hintstyle`, `Xft.antialias`, `Xft.rgba`, `Xft.lcdfilter` in `~/.Xresources`, loaded with `xrdb` and checked with `xrdb -q`. It adds a warning that Qt 6.8 with the xcb backend began to prefer the X resources over fontconfig, so on X those lines can matter even for programs that do support it. Not run: no X server here.

## GTK: files, variables and the Wayland catch

The GTK page's main points, none of which were run here:

- **Where.** GTK 3 reads `$XDG_CONFIG_HOME/gtk-3.0/settings.ini`, system-wide `/etc/gtk-3.0/settings.ini`; GTK 2 reads `~/.gtkrc-2.0` or `$GTK2_RC_FILES`. Only applications started after the edit show the change.
- **What.** `gtk-theme-name`, `gtk-icon-theme-name` and `gtk-font-name`. The wiki notes that the theme and icon names are the names of their **directories**, not the `name` in `index.theme`. Themes live in `~/.themes` or `~/.local/share/themes`, or come as packages.
- **Dark variant.** For GTK 3, `gtk-application-prefer-dark-theme = true`; for GTK 4, `gsettings set org.gnome.desktop.interface color-scheme prefer-dark`. `GTK_THEME=Adwaita:dark` before a command forces a theme for that program.
- **Other places that override.** Desktop environments and applications can override the files. For GTK 4 programs built on libadwaita, the wiki says a custom theme needs special support and may require the `GTK_THEME` variable.
- **Wayland.** The wiki's catch, and the link back to chapter 11: under the Wayland backend, any key that exists in the GSettings schema `org.gnome.desktop.interface` is read from GSettings and not from `settings.ini`. To theme GTK programs on Wayland you set those keys with `gsettings`, or use `GTK_THEME` for the theme alone. `GDK_BACKEND=x11` forces the X backend through Xwayland, as chapter 11 showed.

## Qt: styles, platform themes and a page that says it is out of date

The Qt page marks its own styles section as out of date and needing a Qt 6 update, so read it as a map of ideas rather than a current recipe. Its content:

- Qt 5 chose a style by desktop environment: the selected one in KDE Plasma, GTK in several GTK desktops, and Fusion otherwise. `QT_STYLE_OVERRIDE` or the `-style` flag forces one.
- Outside a full desktop, Qt has no configuration tool of its own and may miss icons. The wiki gives two answers: set `XDG_CURRENT_DESKTOP` to `KDE` or `GNOME` and use that desktop's tool, or install `qt5ct` and `qt6ct`, run them to choose the icon theme, and set `QT_QPA_PLATFORMTHEME=qt5ct:qt6ct` so Qt applications use their settings.
- If a Qt program breaks after a Qt upgrade, the wiki says to check `QT_STYLE_OVERRIDE` and `QT_QPA_PLATFORMTHEME`, because a style plugin built against the old Qt may be the cause.

Those variables are the same kind of thing as chapter 11's `QT_QPA_PLATFORM`. Put them where chapter 13 taught you to put environment: in a file the session reads, for a window manager started from a login shell, `~/.zprofile` or the compositor's own environment setting.

## Why a theme vanishes under root

Both pages report the same problem: user settings files (`settings.ini`, `~/.gtkrc-2.0`, Qt's `Trolltech.conf`) belong to your account, so a graphical program run as another user does not read them. The wiki's fixes are system-wide files under `/etc`, symlinks from them to your files, or running the appearance tool as root. A symlink from `/etc` into your home makes a root process read a file that you, or anything running as you, can write. For colours and fonts that may be acceptable; copy the file instead of linking it if you want the choice to be deliberate, and prefer not to run graphical programs as root at all.

## Practice: a font, two rules and a look

Do this in the VM, after a **snapshot**. The fontconfig steps were run in a throwaway home directory with the fontconfig version in the snapshot line; the GTK file and anything on screen were not.

Record what generic names resolve to, then install a font for yourself (any `.ttf` you already have; here the first one `fc-list` shows):

```text
fc-match serif
fc-match sans-serif
fc-match monospace
mkdir -p ~/.local/share/fonts/demo
cp "$(fc-list : file | grep -m1 '\.ttf:' | cut -d: -f1)" ~/.local/share/fonts/demo/MyDemo.ttf
fc-list | grep MyDemo
fc-query -f '%{family[0]}\n' ~/.local/share/fonts/demo/MyDemo.ttf
```

Write an alias for a family that does not exist, and see it work:

```text
mkdir -p ~/.config/fontconfig/conf.d
cat > ~/.config/fontconfig/fonts.conf << 'EOF'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <alias>
    <family>Made Up Family</family>
    <prefer><family>DejaVu Serif</family></prefer>
  </alias>
</fontconfig>
EOF
fc-match "Made Up Family"
```

Check the file-name rule. The first file is ignored, the second is read; `fc-match -v` prints the effect:

```text
fc-match -v sans-serif | grep hintstyle
cat > ~/.config/fontconfig/conf.d/zz-hint.conf << 'EOF'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <match target="font"><edit name="hintstyle" mode="assign"><const>hintfull</const></edit></match>
</fontconfig>
EOF
fc-match -v sans-serif | grep hintstyle
mv ~/.config/fontconfig/conf.d/zz-hint.conf ~/.config/fontconfig/conf.d/90-hint.conf
fc-match -v sans-serif | grep hintstyle
```

Now the GTK side, then track everything with the alias from chapter 13:

```text
mkdir -p ~/.config/gtk-3.0
printf '[Settings]\ngtk-font-name = DejaVu Sans 11\n' > ~/.config/gtk-3.0/settings.ini
dotfiles add .config/fontconfig .config/gtk-3.0/settings.ini
dotfiles commit -m "fonts and gtk"
dotfiles ls-files
```

Start a GTK 3 application from your window manager and look at its font. Write down: what the three generic names resolve to; the `hintstyle` value before, after the `zz-` file and after the `90-` file; what `fc-match "Made Up Family"` printed before and after; and the output of `dotfiles ls-files`. Expected from the test: the `zz-` file changes nothing, the `90-` file changes `hintstyle`, the alias changes the match, and `ls-files` lists the files you added.

If something fails, restore the snapshot. Common mistakes: a `conf.d` file whose name does not start with a digit; a rule that is correct but loses to a strong binding (try `binding="same"`); a missing XML header; and expecting a running program to notice, when only newly started ones do.

## In the field: what a look can reveal and what it can load

- **System administration.** Fonts installed as packages can be listed, updated and removed; fonts copied by hand cannot. When two machines render differently, compare `fc-match --verbose` on each before touching a file. For software that renders text on a server, such as a report generator, a missing font can be the cause of wrong output.
- **Security engineering.** A font or a theme from an unknown source is a file that libraries parse as you. Font parsing has been a source of vulnerabilities in the past, which is general knowledge, not something the wiki claims, so install fonts from the repositories where you can, and read what you adopt, as with the AUR in chapter 8. The `/etc` symlinks above are the same trade: convenience against a root process trusting a user-writable file.
- **Forensics.** The per-user font directory, the fontconfig user files and the cache under `$XDG_CACHE_HOME/fontconfig` show what an account installed and configured; so do GTK and Qt settings files and the theme directories. They are small, readable and easy to date.
- **Penetration testing.** Settings files and variables that change what a program loads or how it behaves are part of the attack surface of an account: `GTK_THEME`, `QT_QPA_PLATFORMTHEME` and `QT_STYLE_OVERRIDE` name things to load. Know where yours are set, and which of them a stranger could change. Practise only on your own VM.

On your own VM, read-only, add to `machine-card.txt`: the three generic font names and what they resolve to, the number of fonts `fc-list | wc -l` reports, whether `50-user.conf` is enabled (`fc-conflist | grep 50-user`), and which GTK and Qt settings files and variables exist on the machine.

## Key takeaways: fonts, fontconfig and toolkit themes

- Text is fontconfig plus FreeType; widgets are GTK or Qt. They are configured separately, and a bare window manager configures neither.
- Install fonts as packages when you can, otherwise in `~/.local/share/fonts`. `fc-list` shows what exists, `fc-match` shows what an application would get, and `fc-match --verbose` shows the properties.
- A `conf.d` file is read only if its name starts with a digit and ends in `.conf`. The later rule wins, and the user `fonts.conf` is read after the user `conf.d`. Position in the load order decides, not who wrote the rule.
- Presets append; they fill a gap and do not override. An alias can lose to a stronger built-in substitution; `binding="same"` fixed it in the test.
- GTK reads `settings.ini` and `~/.gtkrc-2.0`, but under Wayland the GSettings keys win. Qt outside a full desktop needs a platform theme such as `qt5ct` and `QT_QPA_PLATFORMTHEME`, and its page admits parts are out of date.
- User settings are not read by other accounts, and linking them into `/etc` makes root read a user-writable file.

```quiz
You copied a font into ~/.local/share/fonts/demo/ and want an application to see it. What did the test show?
- [ ] You must run fc-cache as root first, or the font stays hidden
- [x] It appeared in fc-list at once, because fontconfig scans that directory and software refreshes the cache itself
- [ ] It appears only after you add the directory to /etc/fonts/fonts.conf
> The font showed up with no fc-cache run. The wiki says the cache refresh is usually unnecessary, and lists ~/.local/share/fonts among the default paths.
```

```quiz
A rule that sets hintstyle sits in ~/.config/fontconfig/conf.d/zz-hint.conf and does nothing. What is the most likely reason?
- [ ] The rule needs the hintfull value in capital letters
- [x] Files in conf.d are read only when their names start with a digit and end in .conf
- [ ] User rules are always ignored when a preset is enabled
> The manual page and the test agree: zz-hint.conf was ignored and 90-hint.conf took effect. Rename the file with a number prefix.
```

```quiz
An alias prefers DejaVu Serif for Helvetica, but fc-match Helvetica still returns a metric-compatible font. What fixes it?
- [ ] Moving the rule to a file with a lower number
- [ ] Running fc-cache so the rule is compiled
- [x] Adding binding="same" so the rule is not outranked by the system's strong substitution
> The alias did nothing by itself, most likely because the system's own substitution for Helvetica outranks a weakly bound alias. With binding="same" in the alias, or in a match rule as the wiki shows, the result became DejaVu Serif.
```

```quiz
A Qt application under a bare window manager shows no icons and an unfamiliar style. Which approach does the wiki give?
- [ ] Copy the GTK settings.ini file into the Qt configuration directory
- [x] Install qt5ct and qt6ct, choose the theme there, and set QT_QPA_PLATFORMTHEME so Qt reads those settings
- [ ] Set GDK_BACKEND so that Qt falls back to the X backend
> Qt outside a full desktop environment has no tool of its own. The wiki gives qt5ct and qt6ct with QT_QPA_PLATFORMTHEME=qt5ct:qt6ct, or setting XDG_CURRENT_DESKTOP to fake a desktop. GDK_BACKEND concerns GTK, not Qt.
```

```flashcard
What is the difference between fc-list and fc-match?
---
fc-list lists the installed fonts that match a filter, for example a language or a character. fc-match answers what an application would actually get if it asked for a name, after aliases and rules, which is why generic names such as sans-serif can resolve differently on each machine.
```

```flashcard
Why does a GTK theme disappear in a program run as root, and what are two ways out?
---
User settings files such as ~/.config/gtk-3.0/settings.ini are read only for your account. Put the settings in the system-wide file under /etc, or run the appearance tool as root. Symlinking from /etc into your home works, but makes root read a file you can write, so copying is the more deliberate choice.
```

```explain
In your own words: you changed a font rule and nothing changed. List, in order, what you would check, and say what each check would tell you.
---
First fc-match --verbose, to see what the application would actually get, because that shows whether the rule is in effect at all. Then the file name, since a conf.d file must start with a digit and end in .conf. Then the order, because a later rule or a package file numbered above 50 may override mine. Then the binding, since a weak rule loses to a strong one. Last, whether the program uses fontconfig at all or reads its own settings, such as X resources.
```

```resources
- title: Font configuration, ArchWiki
  url: https://wiki.archlinux.org/title/Font_configuration
  source: archwiki
  kind: reference
  why: Font paths, fontconfig rules, hinting, subpixel layout and the LCD filter, fallback fonts and the commands to query them. Its rule priority paragraph carries a disputed banner; test rules with fc-match rather than trusting it.
  checked: 2026-12-19
- title: Fonts, ArchWiki
  url: https://wiki.archlinux.org/title/Fonts
  source: archwiki
  kind: reference
  why: Bitmap and outline formats, installing fonts as packages or by hand, long lists of font packages by script, aliases and fallback order. Some sections are marked as candidates to merge into the page above.
  checked: 2026-12-19
- title: GTK, ArchWiki
  url: https://wiki.archlinux.org/title/GTK
  source: archwiki
  kind: reference
  why: Themes for GTK 2, 3 and 4, settings.ini and GSettings, the dark variant, GDK backends and the Wayland catch, and a long troubleshooting list including themes missing under root.
  checked: 2026-12-19
- title: Qt, ArchWiki
  url: https://wiki.archlinux.org/title/Qt
  source: archwiki
  kind: reference
  why: Qt versions, styles, qt5ct and qt6ct, and fixes for missing icons. The styles section is marked out of date for Qt 6, so read it for the ideas and check the current behaviour before copying settings.
  checked: 2026-12-19
- title: fonts-conf(5), Arch manual pages
  url: https://man.archlinux.org/man/fonts-conf.5
  source: manpage
  kind: reference
  why: The authoritative description of fontconfig configuration: includes, conf.d file naming and ordering, the XDG user files and every rule element and property. Dense, but it settles arguments the wiki cannot.
  checked: 2026-12-19
- title: Subpixel rendering, Wikipedia
  url: https://en.wikipedia.org/wiki/Subpixel_rendering
  source: wikipedia
  kind: detour
  why: Optional. How the red, green and blue parts of each pixel are used to sharpen text, why a wrong layout is worse than none, and how ClearType and FreeType's two methods relate. It explains why one fontconfig line asks which way your panel is wired.
  checked: 2026-10-12
```
