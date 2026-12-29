// UPGRADE.JS: 1 ano, lembrança do dia, sonhos, legendas e deslizar fotos
const fb = () => ({ db: window.firebaseDb, ...window.firebaseDbLib });

function monthsTogether() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  let m = 0;
  while (getAnniversaryDate(m + 1) <= today) m++;
  return m;
}

// Cartão do topo: tempo em anos + lembrança sorteada da galeria
async function initMemories() {
  const home = document.getElementById('page-home');
  const m = monthsTogether(), y = Math.floor(m / 12), r = m % 12;
  const box = document.createElement('div');
  box.className = 'card memory-card';
  if (y) box.innerHTML = `<h2>${y} ano${y > 1 ? 's' : ''}${r ? ` e ${r} ${r > 1 ? 'meses' : 'mês'}` : ''} de nós</h2>`;
  home.prepend(box);
  try {
    const { db, collection, getDocs } = fb();
    const snap = await getDocs(collection(db, 'gallery'));
    const photos = snap.docs.map(d => d.data());
    if (photos.length) {
      const img = new Image(), cap = document.createElement('p'), btn = document.createElement('button');
      img.alt = 'lembrança';
      btn.className = 'diary-submit'; btn.textContent = 'outra lembrança';
      let i = Math.floor(Math.random() * photos.length);
      const show = () => { img.src = photos[i].url; cap.textContent = photos[i].caption || ''; };
      btn.onclick = () => { i = (i + 1) % photos.length; show(); };
      show(); box.append(img, cap, btn);
    }
  } catch (e) { console.warn(e); }
  if (!box.children.length) box.remove();
}

// Lista de sonhos, sincronizada em tempo real
function initDreams() {
  const { db, collection, addDoc, doc, updateDoc, deleteDoc, onSnapshot, serverTimestamp } = fb();
  const list = document.getElementById('dreamList');
  const info = document.getElementById('dreamProgress');
  const input = document.getElementById('dreamInput');
  const fail = () => showToast('não consegui salvar, confira as regras do Firestore');

  document.getElementById('dreamForm').onsubmit = e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    addDoc(collection(db, 'dreams'), { text, done: false, createdAt: serverTimestamp() }).catch(fail);
  };

  onSnapshot(collection(db, 'dreams'), snap => {
    const items = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.done - b.done);
    info.textContent = items.length
      ? `${items.filter(i => i.done).length} de ${items.length} realizados`
      : 'anotem o primeiro plano de vocês';
    list.replaceChildren(...items.map(item => {
      const li = document.createElement('li'), label = document.createElement('label');
      const check = document.createElement('input'), del = document.createElement('button');
      check.type = 'checkbox'; check.checked = item.done;
      check.onchange = () => updateDoc(doc(db, 'dreams', item.id), { done: check.checked }).catch(fail);
      label.append(check, document.createTextNode(item.text));
      del.textContent = '✕'; del.title = 'remover';
      del.onclick = () => confirm('Remover este sonho?') && deleteDoc(doc(db, 'dreams', item.id)).catch(fail);
      li.append(label, del);
      return li;
    }));
  }, fail);
}

const _showPage = showPage;
let _dreamsOn = false;
showPage = (id, btn) => {
  _showPage(id, btn);
  if (id === 'dreams' && !_dreamsOn) { _dreamsOn = true; initDreams(); }
};

// Legendas e gesto de deslizar no visualizador de fotos
function initViewer() {
  const modal = document.getElementById('photoModal');
  const btn = document.createElement('button');
  btn.className = 'modal-btn'; btn.textContent = '✎'; btn.title = 'legenda';
  btn.onclick = async () => {
    const src = document.getElementById('modalImg').getAttribute('src');
    const photo = _allPhotos.find(p => p.url === src);
    const caption = photo && prompt('Legenda da foto:', photo.caption || '');
    if (caption == null) return;
    const { db, doc, updateDoc } = fb();
    try { await updateDoc(doc(db, 'gallery', photo.id), { caption }); await loadPhotos(); showToast('legenda salva ♥'); }
    catch (e) { showToast('erro ao salvar legenda'); }
  };
  modal.querySelector('.modal-toolbar').append(btn);
  let x = 0;
  modal.addEventListener('touchstart', e => x = e.touches[0].clientX, { passive: true });
  modal.addEventListener('touchend', e => {
    const d = e.changedTouches[0].clientX - x;
    if (Math.abs(d) > 50) modalNav(d < 0 ? 1 : -1);
  });
}

const _showApp = showApp;
showApp = () => { _showApp(); initViewer(); initMemories(); };
