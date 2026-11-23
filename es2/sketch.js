// Quadro: Vassily Kandinsky, "Color Study: Squares with Concentric Circles", 1913
// Fonte: https://it.wikipedia.org/wiki/File:Vassily_Kandinsky,_1913_-_Color_Study,_Squares_with_Concentric_Circles.jpg
// Regola cromatica: le combinazioni di colori cambiano al passaggio del cursore, ogni forma è a sé
//   base in bianco e nero, alternata a scacchiera fra i quadrati e fra gli anelli;
//   solo la forma su cui passa il cursore prende un colore saturo della palette,
//   scelto in modo indipendente dalle altre forme;
//   al passaggio il contorno dell'anello si deforma nel punto di ingresso e resta così

// griglia: 4 colonne per 3 righe, quadrati di 200 px
let colonne = 4;
let lato = 200;

// diametri dei cerchi concentrici, dal più grande al più piccolo
let diametri = [170, 125, 80, 40];

// piccoli scostamenti del centro dei cerchi, per mantenere il disegno a mano libera
let scarti = [
  [0, 0], [-6, 4], [5, -3], [-4, 6],
  [6, 2], [-5, -5], [4, 3], [-3, -4],
  [2, 5], [-6, 2], [5, 4], [-4, -3]
];

// colori iniziali in HSL: il bianco è [0, 0, 100], il nero è [0, 0, 0]
// per ogni quadrato: sfondo e quattro cerchi, in alternanza
let configurazioni = [
  [[0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100]],
  [[0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0]],
  [[0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100]],
  [[0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0]],
  [[0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0]],
  [[0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100]],
  [[0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0]],
  [[0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100]],
  [[0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100]],
  [[0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0]],
  [[0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100]],
  [[0, 0, 0], [0, 0, 100], [0, 0, 0], [0, 0, 100], [0, 0, 0]]
];

// toni ammessi per la forma su cui passa il cursore: primari e pochi secondari
let toniAmmessi = [0, 25, 50, 130, 210, 280];

// limiti di saturazione e luminosità per il colore della forma su cui passa il cursore
let saturazioneMinima = 70;
let saturazioneMassima = 100;
let luminositaMinima = 30;
let luminositaMassima = 75;

// ultima forma toccata dal cursore, per cambiare colore una sola volta per passaggio
let ultimaForma = -1;

// finché il mouse non si muove la griglia resta in bianco e nero
let cursoreMosso = false;

// deformazione del contorno dei cerchi
let numeroVertici = 24;             // quanti punti formano il contorno
let massimoVerticiDeformati = 12;   // metà resta invariata: non diventa un altro cerchio
let ampiezzaDeformazione = 0.4;     // spostamento di un passaggio, come frazione del raggio
let margineDeformazione = 4;        // spazio lasciato prima del cerchio successivo
let oltrepassamento = 2;            // quanto il cerchio esterno supera il bordo del quadrato
let larghezzaDeformazione = Math.PI / 3; // area interessata attorno al punto di passaggio
let velocitaDeformazione = 0.2;     // quanto in fretta il contorno raggiunge la nuova forma

// per ogni forma: spostamento attuale e obiettivo dei vertici del contorno
let deformazioni = [];
let obiettivi = [];

function setup() {
  createCanvas(800, 600);
  colorMode(HSL);
  rectMode(CENTER);

  // ogni forma ha il suo contorno, inizialmente perfettamente rotondo
  for (let i = 0; i < configurazioni.length; i++) {
    deformazioni[i] = [];
    obiettivi[i] = [];
    for (let j = 0; j < configurazioni[i].length; j++) {
      deformazioni[i][j] = nuoviOffset();
      obiettivi[i][j] = nuoviOffset();
    }
  }
}

function draw() {
  background(0, 0, 8);

  for (let i = 0; i < configurazioni.length; i++) {
    let x = (i % colonne) * lato + lato / 2;
    let y = floor(i / colonne) * lato + lato / 2;
    let colori = configurazioni[i];

    stroke(0, 0, 10);
    strokeWeight(3);
    let sfondo = colori[0];
    fill(sfondo[0], sfondo[1], sfondo[2]);
    rect(x, y, lato, lato);

    noStroke();
    for (let j = 0; j < diametri.length; j++) {
      let colore = colori[j + 1];
      fill(colore[0], colore[1], colore[2]);
      disegnaCerchio(x + scarti[i][0], y + scarti[i][1], diametri[j], deformazioni[i][j + 1], obiettivi[i][j + 1]);
    }
  }

  // il cursore che entra in una forma nuova le assegna un colore, una volta sola
  if (cursoreMosso) {
    let forma = formaSottoIlCursore();
    let id = idForma(forma);
    if (id !== ultimaForma) {
      ultimaForma = id;
      if (forma !== null) {
        // solo la forma su cui passa esce dal bianco e nero: sceglie il proprio tono
        // dentro la palette, senza legami con le altre forme
        let quadrato = forma[0];
        let anello = forma[1];

        let tono = random(toniAmmessi);
        let saturazione = random(saturazioneMinima, saturazioneMassima);
        let luminosita = random(luminositaMinima, luminositaMassima);
        configurazioni[quadrato][anello] = [tono, saturazione, luminosita];

        // il quadrato non ha un contorno: si deformano tutti gli anelli, compreso il quarto
        if (anello > 0) {
          for (let j = 1; j <= diametri.length; j++) {
            deformaContorno(quadrato, j);
          }
        }
      }
    }
  }
}

function mouseMoved() {
  cursoreMosso = true;
}

// contorno rotondo: tutti gli spostamenti partono da zero
function nuoviOffset() {
  let offset = [];
  for (let k = 0; k < numeroVertici; k++) {
    offset.push(0);
  }
  return offset;
}

// il contorno è un poligono: ogni vertice si avvicina al proprio obiettivo
function disegnaCerchio(cx, cy, diametro, attuali, obiettivo) {
  beginShape();
  for (let k = 0; k < numeroVertici; k++) {
    attuali[k] = lerp(attuali[k], obiettivo[k], velocitaDeformazione);
    let angolo = k * TWO_PI / numeroVertici;
    let raggio = diametro / 2 + attuali[k];
    vertex(cx + cos(angolo) * raggio, cy + sin(angolo) * raggio);
  }
  endShape(CLOSE);
}

// il passaggio del cursore sposta verso l'esterno i vertici vicini al punto di ingresso
function deformaContorno(quadrato, anello) {
  let cx = (quadrato % colonne) * lato + lato / 2 + scarti[quadrato][0];
  let cy = floor(quadrato / colonne) * lato + lato / 2 + scarti[quadrato][1];
  let angoloCursore = (atan2(mouseY - cy, mouseX - cx) + TWO_PI) % TWO_PI;
  let raggio = diametri[anello - 1] / 2;
  let obiettivo = obiettivi[quadrato][anello];

  // il rigonfiamento si ferma prima del cerchio successivo, tranne che nel più esterno
  let spazio = (lato - diametri[anello - 1]) / 2;
  if (anello > 1) {
    spazio = (diametri[anello - 2] - diametri[anello - 1]) / 2;
  } else {
    // il cerchio più esterno è scostato dal centro del quadrato
    spazio -= dist(0, 0, scarti[quadrato][0], scarti[quadrato][1]);
  }
  let limite = max(0, spazio - margineDeformazione);
  if (anello === 1) {
    // l'ultimo cerchio può superare il bordo, gli altri si fermano prima
    limite = spazio + oltrepassamento;
  }

  // una parte del contorno resta sempre rotonda, qualunque sia il numero di passaggi
  let deformati = 0;
  for (let k = 0; k < numeroVertici; k++) {
    if (obiettivo[k] > 0) {
      deformati++;
    }
  }

  for (let k = 0; k < numeroVertici; k++) {
    let angoloVertice = k * TWO_PI / numeroVertici;
    let distanzaAngolare = abs(angoloVertice - angoloCursore);
    distanzaAngolare = min(distanzaAngolare, TWO_PI - distanzaAngolare);

    if (distanzaAngolare < larghezzaDeformazione && (obiettivo[k] > 0 || deformati < massimoVerticiDeformati)) {
      let forza = 1 - distanzaAngolare / larghezzaDeformazione;
      let spostamento = raggio * ampiezzaDeformazione * forza;
      if (obiettivo[k] === 0) {
        deformati++;
      }
      obiettivo[k] = min(obiettivo[k] + spostamento, limite);
    }
  }
}

// identifica una forma in modo univoco, oppure -1 se non c'è nessuna forma sotto il cursore
function idForma(forma) {
  return forma === null ? -1 : forma[0] * (diametri.length + 1) + forma[1];
}

// restituisce quadrato e cerchio sotto il cursore, oppure null se è fuori dal canvas
function formaSottoIlCursore() {
  if (mouseX < 0 || mouseX >= width || mouseY < 0 || mouseY >= height) {
    return null;
  }

  let colonna = floor(mouseX / lato);
  let riga = floor(mouseY / lato);
  let indice = riga * colonne + colonna;
  if (indice < 0 || indice >= configurazioni.length) {
    return null;
  }

  let x = colonna * lato + lato / 2;
  let y = riga * lato + lato / 2;
  let distanza = dist(mouseX, mouseY, x + scarti[indice][0], y + scarti[indice][1]);

  // i cerchi vanno dal più grande al più piccolo: l'ultimo che contiene
  // il cursore è quello che si vede sopra gli altri
  let elemento = 0;
  for (let j = 0; j < diametri.length; j++) {
    if (distanza <= diametri[j] / 2) {
      elemento = j + 1;
    }
  }

  return [indice, elemento];
}
