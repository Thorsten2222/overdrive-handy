# Overdrive for your phone

**English** | [Deutsch](README.de.md)

**Anki Overdrive controller for your phone, as a browser app.** Drive your Anki Overdrive cars straight from your phone: free driving, races against the computer or friends, and battles with weapons. The app runs in the browser and talks to the cars over Bluetooth Low Energy (Web Bluetooth). It is available in English and German. You need no PC and no account, and nothing from an app store except the Bluefy browser on iPhone.

**Open the app: https://thorsten2222.github.io/overdrive-mobile/**

<p>
<img src="bilder/en/garage.webp" width="24%" alt="Garage with three cars">
<img src="bilder/en/setup.webp" width="24%" alt="Setting up a new race">
<img src="bilder/en/fahrt.webp" width="24%" alt="Driving with track map, throttle and weapons">
<img src="bilder/en/ende.webp" width="24%" alt="Winners' podium">
</p>

## What you need

- Anki Overdrive cars and track pieces that form a closed circuit
- **iPhone:** the free Bluefy browser, because Safari does not support Bluetooth
- **Android:** Chrome

No cars at hand? You can still have a look: "Try without cars" starts three simulated cars.

## Getting started

1. Switch on a car and put it on the track. It must not be connected to any other device.
2. Tap "Connect car" and pick the car from the list.
3. The first time, set its model and colour. The car flashes so you can tell which one it is. The app remembers your choice.
4. Tap the car and drive off, or tap "Race".

## Driving

**Throttle (normal controls):** Put your finger on the large bar and hold it; higher up is faster. When you let go, the car stops. You set the top speed in the garage.

**Steering:** The track has four lanes. You change lanes in one of four ways:

- with the left and right arrows
- by swiping
- by tapping the lane you want
- by tilting the phone

**Easy mode:** Two large buttons replace the throttle bar, with throttle on top and brake below. The car speeds up while you hold the throttle and rolls to a stop in just over two seconds after you let go. The three weapons sit underneath. In landscape, steering uses the full height on the left. Turn it on in the garage under "Controls".

<img src="bilder/en/easy.webp" width="70%" alt="Easy mode in landscape: steering on the left, throttle, brake and weapons on the right">

**Battery:** The garage and the driving screen show each car's charge level. The app warns you below about 3.6 volts. If a car loses its connection, the app remembers for that day how often it happened, when it last happened and at what voltage.

In free driving, the car can also make a U-turn and change its lights. Left-handed drivers can swap the throttle side, and the app works in portrait and landscape.

**Sound:** You hear the engine, the start lights and the weapons. In the garage you can switch off the engine or all sound. If an iPhone stays silent, check the mute switch on its side.

**Language:** The app follows your phone's language. You can switch between English and German in the garage. Other players choose their language on their own phones.

## Races

Up to four cars compete, one per lane. For each car you decide whether you, another player or the computer drives it (easy, medium or hard).

| Mode | Goal |
|---|---|
| Race | First to finish all laps wins (3, 5, 10 or 20 laps) |
| With weapons | Like a race, but hits slow you down |
| Battle | Everyone has three lives, last one standing wins |

**Tournament:** Drive 3, 5 or 7 races in a row. Each race gives 5, 3, 2 and 1 points for places one to four; cars that do not finish get none. You see the standings after each race and the overall winner at the end.

If the app does not know the track yet, the cars first drive one or two laps on their own to scan it. Then they drive to the start by themselves and the lights count down. If you have rebuilt the track, choose "Scan track again and start".

## Weapons

| Weapon | Effect | Damage | Reload |
|---|---|---|---|
| Blaster | hits the next car just ahead of you in the same lane | 20 | 1 s |
| Mine | stays behind you in your lane for 30 seconds, three at most | 35 | 4 s |
| Shield | blocks all hits for three seconds | – | 10 s |

Every car has 100 health. A hit slows you down briefly. At zero you roll slowly for three seconds and are then back at full health; in a battle this costs a life. Careful: your own mines can hit you too.

The buttons show what is possible right now: the Blaster glows yellow and names the car you will hit. The Mine shows how long it needs to reload, the Shield how long it stays active.

## Playing with several phones

1. The first phone connects the cars and taps "Second phone: show QR code".
2. The others scan the code with their camera. Safari or Chrome is enough there, Bluefy is not needed.
3. Everyone chooses a car.

Up to four more phones can join. The first phone controls all the cars, so it must stay switched on and on the page. All phones need internet access. If someone leaves in the middle of a race, the computer takes over their car.

## Best times

For each track, the app remembers the ten fastest laps, listed by driver and car. Computer opponents do not count.

## Troubleshooting

- **A car does not appear in the list:** Is it switched on and charged? Is it still connected to another phone or a PC?
- **"This browser cannot control the cars":** Use Bluefy instead of Safari on iPhone, and Chrome on Android.
- **A car loses its connection:** The garage shows the voltage at which it happened. If it was low, charge the car; otherwise move the phone closer to the track.
- **The track is not recognised:** Check that all pieces are firmly connected and the circuit is closed, then scan it again.
- **The cars stop when you switch apps:** This is intentional, so that no car keeps driving unattended.
- **A new version does not show up:** Reload the page. The version number is at the very bottom of the garage.

## Privacy

The app has no account, no ads and no visitor tracking. Your name, cars, track, best times, settings and a random ID stay in your browser's storage.

The page is hosted on GitHub Pages. Like any web server, GitHub sees your IP address when you open it.

Only when driving with several phones: so that the phones can find each other, IP addresses go to the [PeerJS](https://peerjs.com) pairing service and a Google server. Other players can technically see your IP address too. The phones share names, IDs, race status and best times with each other.

## Technical details

Plain HTML and JavaScript with no build step. You can host the page on any web server with HTTPS. The code comments are in German.

| File | Contents |
|---|---|
| `index.html`, `app.js` | User interface |
| `kern.js` | Bluetooth, track scanning, race rules, weapons and computer opponents |
| `netz.js` | Connection to other phones |
| `sprache.js` | English translation and language selection |
| `ton.js` | Sounds: V8 engine, weapons, start lights; generated in the browser |
| `autos.js`, `autofotos.js` | Drawings and pictures of the cars |
| `test_kern.js` | Tests with simulated cars, run with `node test_kern.js` |

## Notes

This is a private hobby project, not affiliated with Anki or Digital Dream Labs. The car pictures are my own designs. The Bluetooth protocol follows the open [drive-sdk](https://github.com/anki/drive-sdk) (Apache 2.0). Licences of the bundled libraries: [`lib/LIZENZEN.txt`](lib/LIZENZEN.txt).
