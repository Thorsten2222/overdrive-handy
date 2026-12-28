# Overdrive fürs Handy

Steuert Anki-Overdrive-Autos direkt vom Handy über Bluetooth: frei fahren, Rennen und Kampf mit Waffen. Ohne PC, ohne Konto, ohne Installation.

**App öffnen: https://thorsten2222.github.io/overdrive-handy/**

- **iPhone:** im kostenlosen Browser Bluefy öffnen (Safari kann kein Bluetooth)
- **Android:** in Chrome öffnen

## So geht es los

1. Auto einschalten und auf die Bahn stellen. Es darf mit keinem anderen Gerät verbunden sein.
2. In der App auf „Auto verbinden“ tippen, dann Modell und Farbe wählen.
3. Auto antippen und losfahren, oder auf „Rennen“ tippen.

Beim ersten Rennen fahren die Autos ein bis zwei Runden allein und lesen die Strecke ein. Keine Autos zur Hand? „Ohne Autos ausprobieren“ startet drei simulierte Autos.

## Was die App kann

- **Drei Spielarten:** Rennen über 3 bis 20 Runden, Rennen mit Waffen und Kampf mit drei Leben, mit bis zu vier Autos
- **Computergegner** in drei Stärken
- **Lenken** mit Pfeilen, Wischen, Antippen der Spur oder Kippen des Handys
- **Mehrere Handys:** weitere Mitspieler scannen einen QR-Code und fahren mit, dort genügt Safari oder Chrome
- **Streckenkarte** mit allen Autos und **Bestzeiten** je Strecke, Fahrer und Auto

| Waffe | Wirkung | Nachladen |
|---|---|---|
| Blaster | trifft das nächste Auto vor dir auf derselben Spur | 1 s |
| Mine | bleibt hinter dir auf der Spur liegen, höchstens drei | 4 s |
| Schild | schützt drei Sekunden vor Treffern | 10 s |

## Daten

Autos, Name und Bestzeiten speichert die App nur auf deinem Handy. Erst wenn du ein weiteres Handy dazuholst, verbindet sie sich mit dem öffentlichen Vermittlungsdienst von [PeerJS](https://peerjs.com). Die Mitspieler sehen dann die Namen und Bestzeiten.

## Hinweise

Privates Bastelprojekt, nicht mit Anki oder Digital Dream Labs verbunden. Funkprotokoll nach dem offenen [drive-sdk](https://github.com/anki/drive-sdk) (Apache 2.0). Lizenzen der mitgelieferten Bibliotheken: [`lib/LIZENZEN.txt`](lib/LIZENZEN.txt).
