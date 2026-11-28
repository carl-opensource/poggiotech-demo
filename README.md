# PoggioTech — Concept website (demo)

Concept di sito web premium per **PoggioTech**, negozio di informatica, telefonia e riparazioni a Poggio Rusco (MN).
Il sito ufficiale (poggiotech.it) è oggi una pagina "coming soon": questa demo mostra come potrebbe essere.

> ⚠️ Demo non ufficiale, realizzata a scopo dimostrativo. Non affiliata a PoggioTech.

**Live demo:** https://carl-opensource.github.io/poggiotech-demo/

## Cosa c'è dentro

- **Smartphone 3D in tempo reale** (Three.js) costruito interamente in codice: vetro, display OLED, telaio con tasti, scheda logica con chip e schermature, fotocamere, batteria, scocca e viti.
- **Exploded view guidata dallo scroll** nella sezione Riparazioni: il telefono si apre strato per strato, con linee guida, contorni "blueprint", raggio di scansione ed etichette dei componenti. Funziona anche da smartphone.
- **Schermo live**: blocco schermo con orologio reale nell'hero; durante la riparazione diventa un'app di diagnosi con anello di avanzamento e checklist (Diagnosi → guasto batteria in arancione → sostituzione → collaudo verde al 100%).
- **Sostituzione batteria animata** nello step "Intervento" e contorni colorati che raccontano ogni fase.
- Post-processing **bloom** (UnrealBloomPass), **luce che segue il puntatore** con riflessi su vetro e metallo, sciame di micro-componenti in orbita (InstancedMesh), animazione d'ingresso in cui il telefono si **assembla** pezzo per pezzo.
- **Telefono esploso interattivo**: a telefono aperto si trascina per ruotarlo e si clicca/tocca un pezzo (o la sua etichetta) per vederlo uscire dalla pila, con scheda su funzione, sintomi tipici, tempi e pulsante "Chiedi preventivo" che precompila il form.
- **Vetro crepato che si ripara**: crepa generata in codice che si allarga dal punto d'impatto e viene "risaldata" da una linea di luce (all'avvio e nello step Intervento).
- **Look da studio fotografico**: ambiente con softbox e strip light per i riflessi, riflesso mobile sul vetro, ombra morbida sotto il telefono, particelle con profondità di campo.
- **Stima nel preventivo**: scegliendo dispositivo e problema compaiono tempo e fascia di prezzo (valori di esempio da confermare col negozio) e il telefono 3D si apre a metà mostrando il pezzo coinvolto.
- **Configuratore PC gaming in 3D**: case con vetro temperato, scheda madre, ventole che girano; CPU, scheda video, RAM, SSD, raffreddamento ad aria o a liquido e colore LED si montano con un'animazione. Barre prestazioni, budget indicativo e invio della configurazione su WhatsApp.
- **Mappa 3D reale di Poggio Rusco**: 1.300+ edifici e le strade estrusi dai dati OpenStreetMap, negozio evidenziato con fascio di luce, percorso a piedi dalla stazione (~710 m, ~9 min) calcolato sul grafo stradale; pulsante per passare alla mappa Google.
- **Stato riparazione (demo)**: inserendo il numero di ricevuta (es. PT-1024) compare la timeline Ricevuto → Diagnosi → In riparazione → Collaudo → Pronto.
- Sfondo aurora in shader GLSL, particelle, anelli orbitali e parallasse col mouse.
- Smooth scroll (Lenis), animazioni di testo e reveal (GSAP + ScrollTrigger), bottoni magnetici, card con tilt 3D e glow.
- **Preventivo in 30 secondi**: form che compone il messaggio e apre WhatsApp verso il negozio.
- Stato **"Aperto ora / Chiuso"** calcolato in tempo reale sul fuso Europe/Rome, orari con giorno corrente evidenziato.
- Contatti, dati strutturati Schema.org (`ComputerStore`) per la SEO, meta Open Graph.
- Responsive, `prefers-reduced-motion` rispettato, fallback se WebGL non è disponibile.

## Stack

HTML + CSS + JavaScript ES modules, senza build step. Librerie da CDN: Three.js 0.170, GSAP 3.12, Lenis 1.1.

## Avvio in locale

```bash
npx http-server . -p 5173
```

Poi apri http://localhost:5173.

## Fonti delle informazioni

Dati pubblici verificati a novembre 2026:
- Google Maps: 4,5★ su 61 recensioni; acquisti in negozio, ritiro in negozio, consegna a domicilio.
- Facebook (1.528 follower, 94% di valutazioni positive su 14): orari aggiornati (lun–ven 08:30–12:30 / 15:00–19:00, sab 08:30–12:30), fisso momentaneamente non attivo → WhatsApp 350 065 9203, servizio SPID.
- Instagram @poggiotech (770+ follower): corsi di informatica, ricondizionati.
- eBay (store poggiotech), Fermopoint/BRT e FedEx ProntoPacco, registri aziendali (P.IVA 02545730208).

Dati cartografici © OpenStreetMap contributors (ODbL).
