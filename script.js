// I testi sono tutti in index.html. Qui gestiamo la partita.
let punti = 0, livello = 0, serie = 0, record = 0, errori = 0;
let inizio, primo, base, timer, slide, scelto, avviso;
let fase = 1, trovate = 0, aloni = [];

function elemento(id) {
  return document.getElementById(id);
}

function mostra(id) {
  for (let pagina of document.querySelectorAll(".schermata")) {
    pagina.classList.toggle("nascosto", pagina.id !== id);
  }
  window.scrollTo(0, 0);
}

function ricomincia() {
  location.reload();
}

function inizia() {
  inizio = Date.now();
  elemento("barra").classList.remove("nascosto");
  avviaLivello(1);
}

function avviaLivello(n) {
  if (n === 6) return finale();
  livello = n;
  base = punti;
  serie = 0;
  primo = 0;
  trovate = 0;
  mostra("livello-" + n);
  elemento("comandi").hidden = false;
  elemento("premio").hidden = true;
  elemento("avanti").hidden = true;
  elemento("messaggio").textContent = "";
  aggiornaTempo();
  timer = setInterval(aggiornaTempo, 250);

  if (n === 1) livello1();
  if (n === 2) livello2();
  if (n === 3) livello3();
  if (n === 4) livello4();
  if (n === 5) livello5();
}

// Punteggio e tempo
function aggiornaTempo() {
  let secondi = primo ? Math.floor((Date.now() - primo) / 1000) : 0;
  elemento("bonus").textContent = Math.max(0, 30 - secondi);
  elemento("serie").textContent = serie;
}

function aggiungiPunti(n) {
  if (!primo) primo = Date.now();
  if (avviso) avviso.hidden = true;
  punti = Math.max(0, punti + n);
  elemento("punti").textContent = punti;
  elemento("messaggio").textContent = (n > 0 ? "+" : "") + n;
  aggiornaTempo();
}

function corretto() {
  serie++;
  record = Math.max(record, serie);
  aggiungiPunti(Math.min(20, 10 + (serie - 1) * 2));
}

function errore(id) {
  errori++;
  serie = 0;
  aggiungiPunti(-5);
  avviso = elemento(id);
  avviso.hidden = false;
}

function completaLivello() {
  clearInterval(timer);
  let extra = Number(elemento("bonus").textContent);
  punti += extra;
  elemento("punti").textContent = punti;
  elemento("extra").textContent = extra;
  elemento("premio").hidden = false;
  elemento("area-" + livello).inert = true;
  document.querySelector("#livello-" + livello + " .esito").hidden = false;
  document.querySelectorAll("#parziali span")[livello - 1].textContent = punti - base;
  elemento("avanti").hidden = false;
  elemento("prossimo").hidden = livello === 5;
  elemento("fine").hidden = livello !== 5;
  elemento("avanti").scrollIntoView({block:"nearest"});
}

// Funzioni condivise dalle piastre e dai giochi di memoria
function mescola(lista) {
  for (let i = lista.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    let prima = lista[i];
    lista[i] = lista[j];
    lista[j] = prima;
  }
  return lista;
}

function piastra(disco, vuoti = [], azione = null) {
  const posizioni = [[39,18],[61,18],[18,39],[39,39],[61,39],[82,39],
                     [18,61],[39,61],[61,61],[82,61],[39,82],[61,82]];
  disco.replaceChildren();
  posizioni.forEach(([x,y], i) => {
    let cella = document.createElement(azione ? "button" : "span");
    cella.className = "cella colonia";
    cella.style.left = x + "%";
    cella.style.top = y + "%";
    if (vuoti.includes(i)) cella.classList.add("placca");
    cella.setAttribute("aria-label", String(i + 1));
    if (azione) cella.onclick = () => azione(i, cella);
    disco.append(cella);
  });
}

function trePosizioni() {
  return mescola([0,1,2,3,4,5,6,7,8,9,10,11]).slice(0,3);
}

function segna(cella) {
  cella.disabled = true;
  cella.classList.add("ok");
  trovate++;
  corretto();
}

// 1. Confronta due righe di simboli
function livello1() {
  piastra(elemento("l1-griglia"));
  trascina("#l1-griglia", "#lettore", () => {
    corretto();
    elemento("archivio").hidden = true;
    elemento("istruzione1").hidden = true;
    elemento("confronto").hidden = false;
  });
  let diverse = mescola([0,1,2,3,4,5]).slice(0,2);
  document.querySelectorAll("#simboli span").forEach((simbolo,i) => {
    let tasto = document.createElement("button");
    tasto.textContent = diverse.includes(i) ? "✺" : simbolo.textContent;
    tasto.onclick = () => {
      if (!diverse.includes(i)) return errore("errore1");
      segna(tasto);
      elemento("differenze").textContent = trovate;
      if (trovate === 2) completaLivello();
    };
    elemento("simboli").append(tasto);
  });
}

// 2. Regola il fuoco, poi cerca le tre placche
let centro = 40 + Math.floor(Math.random() * 36);
function mettiAFuoco() {
  let distanza = Math.abs(elemento("fuoco").value - centro);
  let sfocato = distanza > 9;
  elemento("piastre").style.filter = sfocato ? "blur(" + distanza / 9 + "px)" : "";
  elemento("piastre").inert = sfocato;
  elemento("nitido").hidden = sfocato;
  elemento("sfocato").hidden = !sfocato;
}

function livello2() {
  elemento("fuoco").value = 0;
  mettiAFuoco();
  for (let disco of document.querySelectorAll("#piastre .piastra")) {
    let vuoti = disco.id === "mista" ? trePosizioni() : [];
    piastra(disco, vuoti, (i,cella) => {
      if (!vuoti.includes(i)) return errore("errore2");
      segna(cella);
      elemento("placche").textContent = trovate;
      if (trovate === 3) completaLivello();
    });
  }
}

// 3. Impronta, replica e memoria
function passo(n) {
  elemento("passo" + fase).hidden = true;
  fase = n;
  elemento("passo" + fase).hidden = false;
}

function livello3() {
  aloni = trePosizioni();
  piastra(elemento("originale"));
  trascina("#velo", "#originale, #replica", (velo, meta) => {
    if (fase === 1 && meta.id === "originale") {
      corretto();
      elemento("impronta").hidden = false;
      passo(2);
    } else if (fase === 2 && meta.id === "replica") {
      corretto();
      velo.hidden = true;
      passo(3);
      piastra(meta, aloni, l3Click);
    } else errore("ordine");
  });
}

function l3Click(i, cella) {
  if (!aloni.includes(i)) return errore("errore3");
  segna(cella);
  if (trovate < 3) return;
  cella.parentElement.inert = true;
  if (fase === 3) {
    passo(4);
    elemento("ricordo").hidden = false;
  } else {
    elemento("passo5").hidden = true;
    elemento("domanda").hidden = false;
  }
}

function memoria() {
  passo(5);
  trovate = 0;
  elemento("avviso").hidden = true;
  elemento("copia").hidden = true;
  elemento("ricordo").hidden = true;
  piastra(elemento("originale"), [], l3Click);
}

// 4 e 5. Ogni tessera ha la propria destinazione in data-meta nell'HTML
function livello4() {
  piastra(document.querySelector("#lisi .piastra"), [0,2,4,6,8,10]);
  piastra(document.querySelector("#integre .piastra"));
  ordina("schede");
}

function livello5() {
  ordina("vignette");
}

function ordina(id) {
  let gruppo = elemento(id);
  let carte = mescola(Array.from(gruppo.children));
  if (carte[0].dataset.meta === "prima") carte.reverse();
  gruppo.append(...carte);
  trascina("#" + id + " button", "#area-" + livello + " .dest", (carta, meta) => {
    if (carta.dataset.meta !== meta.id) return errore("errore" + livello);
    segna(carta);
    meta.append(carta);
    if (trovate === 3) completaLivello();
  });
}

// Trascinamento comune a mouse, touch e tastiera
function trascina(oggetti, destinazioni, posa) {
  function seleziona(oggetto) {
    if (scelto) scelto.classList.remove("scelto");
    scelto = oggetto;
    if (scelto) scelto.classList.add("scelto");
  }

  for (let meta of document.querySelectorAll(destinazioni)) {
    meta.tabIndex = 0;
    meta.onclick = () => {
      if (!scelto) return;
      let oggetto = scelto;
      seleziona(null);
      posa(oggetto, meta);
    };
    meta.onkeydown = e => {
      if (e.target === meta && e.key === "Enter") meta.click();
    };
  }

  for (let oggetto of document.querySelectorAll(oggetti)) {
    oggetto.onkeydown = e => {
      if (e.key === "Enter" || e.key === " ") seleziona(oggetto);
    };
    oggetto.onpointerdown = e => {
      if (oggetto.disabled || !e.isPrimary || e.button !== 0) return;
      seleziona(oggetto);
      oggetto.setPointerCapture(e.pointerId);
      oggetto.onpointermove = f => {
        oggetto.style.translate = (f.clientX-e.clientX)+"px "+(f.clientY-e.clientY)+"px";
      };
      function ripristina() {
        oggetto.style.translate = "";
        oggetto.onpointermove = oggetto.onpointerup = null;
      }
      oggetto.onpointercancel = ripristina;
      oggetto.onpointerup = f => {
        ripristina();
        let meta = document.elementFromPoint(f.clientX, f.clientY)?.closest(destinazioni);
        if (meta) meta.click();
      };
    };
  }
}

// Riepilogo e fotografie
function finale() {
  mostra("finale");
  elemento("barra").classList.add("nascosto");
  elemento("comandi").hidden = true;
  elemento("punti-finali").textContent = punti;
  elemento("errori").textContent = errori;
  elemento("record").textContent = record;
  let t = Math.floor((Date.now() - inizio) / 1000);
  elemento("durata").textContent = Math.floor(t/60) + ":" + String(t%60).padStart(2,"0");
  slide = setInterval(cambiaFoto, 6000);
}

function cambiaFoto() {
  elemento("foto1").hidden = !elemento("foto1").hidden;
  elemento("foto2").hidden = !elemento("foto2").hidden;
}

// Illustrazione sulla copertina. Il numero di puntini si può cambiare qui.
const copertina = document.querySelector("#campione .piastra");
for (let i = 0; i < 82; i++) {
  let raggio = Math.sqrt(i) * 4.65;
  let colonia = document.createElement("span");
  colonia.className = "cella colonia";
  if (i % 17 === 2) colonia.classList.add("placca");
  colonia.style.left = 50 + raggio * Math.cos(i * 2.4) + "%";
  colonia.style.top = 50 + raggio * Math.sin(i * 2.4) + "%";
  colonia.style.width = 6 + i % 6 + "%";
  copertina.append(colonia);
}
