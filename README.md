# Overdrive fürs Handy

Mit dieser App steuerst du Anki-Overdrive-Autos direkt vom Handy: frei fahren, Rennen gegen den Computer oder Freunde und Kämpfe mit Waffen. Sie läuft im Browser und spricht per Bluetooth mit den Autos. Die Oberfläche gibt es auf Deutsch und Englisch. Du brauchst keinen PC, kein Konto und nichts aus dem App Store außer auf dem iPhone den Browser Bluefy.

**App öffnen: https://thorsten2222.github.io/overdrive-handy/**

<p>
<img src="bilder/garage.webp" width="24%" alt="Garage mit drei Autos">
<img src="bilder/setup.webp" width="24%" alt="Neues Rennen einstellen">
<img src="bilder/fahrt.webp" width="24%" alt="Fahrt mit Streckenkarte, Gas und Waffen">
<img src="bilder/ende.webp" width="24%" alt="Siegerpodest">
</p>

## Was du brauchst

- Anki-Overdrive-Autos und Bahnteile, die einen geschlossenen Rundkurs ergeben
- **iPhone:** den kostenlosen Browser Bluefy, denn Safari kann kein Bluetooth
- **Android:** Chrome

Ohne Autos kannst du die App trotzdem ansehen: „Ohne Autos ausprobieren“ startet drei simulierte Autos.

## So geht es los

1. Auto einschalten und auf die Bahn stellen. Es darf mit keinem anderen Gerät verbunden sein.
2. Auf „Auto verbinden“ tippen und das Auto in der Liste auswählen.
3. Beim ersten Mal Modell und Farbe einstellen. Das Auto blinkt dabei, damit du es erkennst. Die App merkt sich die Angaben.
4. Das Auto antippen und losfahren oder auf „Rennen“ tippen.

## Fahren

**Gas:** Finger auf den großen Balken legen und halten, weiter oben ist schneller. Lässt du los, bleibt das Auto stehen. Das Höchsttempo stellst du in der Garage ein.

**Lenken:** Die Bahn hat vier Spuren. Du wechselst sie auf eine von vier Arten:

- mit den Pfeilen links und rechts
- durch Wischen
- durch Antippen der gewünschten Spur
- durch Kippen des Handys

Beim freien Fahren kann das Auto außerdem wenden und das Licht wechseln. Die Gasseite lässt sich für Linkshänder tauschen, und die App funktioniert hoch und quer.

**Ton:** Motor, Ampel und Waffen sind zu hören. In der Garage schaltest du den Motor oder den ganzen Ton aus. Bleibt ein iPhone stumm, prüfe den Stummschalter an der Seite.

**Sprache:** Die App richtet sich nach der Sprache deines Handys. In der Garage kannst du zwischen Deutsch und Englisch wechseln. Mitspieler wählen ihre Sprache auf dem eigenen Handy selbst.

## Rennen

Bis zu vier Autos treten an, eins je Spur. Für jedes legst du fest, ob du selbst, ein Mitspieler oder der Computer fährt (leicht, mittel oder schwer).

| Spielart | Ziel |
|---|---|
| Rennen | Wer zuerst alle Runden schafft, gewinnt (3, 5, 10 oder 20 Runden) |
| Mit Waffen | Wie Rennen, aber Treffer bremsen |
| Kampf | Jeder hat drei Leben, wer übrig bleibt, gewinnt |

**Turnier:** Fahrt 3, 5 oder 7 Rennen hintereinander. Je Rennen gibt es 5, 3, 2 und 1 Punkte für die Plätze eins bis vier, wer nicht ins Ziel kommt, geht leer aus. Nach jedem Rennen siehst du den Zwischenstand, am Ende den Gesamtsieger.

Kennt die App die Strecke noch nicht, fahren die Autos zuerst ein bis zwei Runden allein und lesen sie ein. Danach fahren sie selbst zum Start, und die Ampel zählt herunter. Hast du umgebaut, wählst du „Strecke neu einlesen und starten“.

## Waffen

| Waffe | Wirkung | Schaden | Nachladen |
|---|---|---|---|
| Blaster | trifft das nächste Auto kurz vor dir auf derselben Spur | 20 | 1 s |
| Mine | bleibt hinter dir auf deiner Spur liegen, 30 Sekunden lang, höchstens drei gleichzeitig | 35 | 4 s |
| Schild | wehrt drei Sekunden lang alle Treffer ab | – | 10 s |

Jedes Auto hat 100 Kraft. Ein Treffer bremst kurz. Bei null rollst du drei Sekunden langsam weiter und bist danach wieder voll da, im Kampf kostet das ein Leben. Vorsicht: Auch deine eigenen Minen können dich treffen.

Die Knöpfe zeigen, was gerade geht: Der Blaster leuchtet gelb und nennt das Auto, das du triffst. Die Mine zeigt, wie lange sie lädt, der Schild seine Restzeit.

## Mit mehreren Handys

1. Das erste Handy verbindet die Autos und tippt auf „Zweites Handy: QR-Code zeigen“.
2. Die anderen scannen den Code mit der Kamera. Dort genügt Safari oder Chrome, Bluefy ist nicht nötig.
3. Jeder wählt sein Auto.

Bis zu vier weitere Handys können dazukommen. Das erste Handy steuert alle Autos, deshalb muss es eingeschaltet und auf der Seite bleiben. Alle Handys brauchen Internet. Steigt jemand mitten im Rennen aus, übernimmt der Computer das Auto.

## Bestzeiten

Die App merkt sich je Strecke die zehn schnellsten Runden, getrennt nach Fahrer und Auto. Computergegner zählen nicht mit.

## Wenn etwas nicht klappt

- **Auto erscheint nicht in der Liste:** Ist es eingeschaltet und geladen? Ist es noch mit einem anderen Handy oder PC verbunden?
- **„Dieser Browser kann die Autos nicht ansteuern“:** Auf dem iPhone Bluefy statt Safari nehmen, auf Android Chrome.
- **Strecke wird nicht erkannt:** Prüfen, ob alle Teile fest stecken und der Kurs geschlossen ist, dann neu einlesen.
- **Autos halten an, wenn du die App wechselst:** Das ist Absicht, damit kein Auto unbeaufsichtigt weiterfährt.
- **Neue Fassung erscheint nicht:** Seite neu laden. Die Nummer steht in der Garage ganz unten.

## Datenschutz

Die App hat kein Konto, keine Werbung und keine Besucherzählung. Name, Autos, Strecke, Bestzeiten, Einstellungen und eine zufällige Kennung bleiben im Speicher deines Browsers.

Die Seite liegt bei GitHub Pages. GitHub sieht beim Aufruf wie jeder Webserver deine IP-Adresse.

Nur beim Fahren mit mehreren Handys: Damit sich die Handys finden, gehen IP-Adressen an den Vermittlungsdienst [PeerJS](https://peerjs.com) und einen Google-Server. Auch die Mitspieler können deine IP-Adresse technisch sehen. Untereinander tauschen die Handys Namen, Kennung, Rennstand und Bestzeiten aus.

## Technik

Reines HTML und JavaScript ohne Bauschritt. Die Seite lässt sich auf jedem Webserver mit HTTPS ablegen.

| Datei | Inhalt |
|---|---|
| `index.html`, `app.js` | Oberfläche |
| `kern.js` | Bluetooth, Streckenerkennung, Rennregeln, Waffen und Computergegner |
| `netz.js` | Verbindung zu weiteren Handys |
| `sprache.js` | Englische Übersetzung und Sprachwahl |
| `ton.js` | Geräusche: V8-Motor, Waffen, Ampel; im Browser berechnet |
| `autos.js`, `autofotos.js` | Zeichnungen und Bilder der Autos |
| `test_kern.js` | Tests mit simulierten Autos, Aufruf: `node test_kern.js` |

## Hinweise

Privates Bastelprojekt, nicht mit Anki oder Digital Dream Labs verbunden. Die Autobilder sind eigene Entwürfe. Das Funkprotokoll folgt dem offenen [drive-sdk](https://github.com/anki/drive-sdk) (Apache 2.0). Lizenzen der mitgelieferten Bibliotheken: [`lib/LIZENZEN.txt`](lib/LIZENZEN.txt).

## English summary

**Anki Overdrive controller for your phone, as a browser app.** Drive your Anki Overdrive cars over Bluetooth Low Energy (Web Bluetooth): free driving, races, tournaments, weapons, battle mode, sound and computer opponents. No PC, no account and no app store download of its own. More players can join from their own phones by scanning a QR code.

- **iPhone:** open the app in the free Bluefy browser (Safari has no Web Bluetooth)
- **Android:** open the app in Chrome
- **Start here:** https://thorsten2222.github.io/overdrive-handy/

The app is available in English and German. It follows your phone's language, and you can switch in the garage.

**Privacy:** The app has no account, no ads and no visitor tracking. Your name, cars, track, best times, settings and a random ID stay in your browser’s storage. The page is hosted on GitHub Pages. Like any web server, GitHub sees your IP address when you open it. Only when driving with several phones: so that the phones can find each other, IP addresses go to the PeerJS pairing service and a Google server. Other players can technically see your IP address too. The phones share names, IDs, race status and best times with each other.

This is a private hobby project, not affiliated with Anki or Digital Dream Labs.
