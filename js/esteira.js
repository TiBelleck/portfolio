// Linha de automação em 3D do topo: documentos entram, a IA confere e o dashboard se atualiza.
import * as T from './three.module.min.js';
import { RoundedBoxGeometry } from './RoundedBoxGeometry.js';

const PERIODO = 10000, INICIO = -5, FIM = 5, MAQUINA = -1;
const limita = v => Math.min(1, Math.max(0, v));
const suave = v => v * v * (3 - 2 * v);

export async function criaEsteira(alvo) {
  await Promise.all(['700', '600', '500'].map(p => document.fonts.load(p + ' 40px Archivo'))).catch(() => {});
  const render = new T.WebGLRenderer({ antialias: true, alpha: true });
  render.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  render.shadowMap.enabled = true;
  render.shadowMap.type = T.PCFSoftShadowMap;
  render.domElement.setAttribute('aria-hidden', 'true');

  const cena = new T.Scene(), mundo = new T.Group(), camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 100);
  cena.add(mundo, new T.HemisphereLight(0xffffff, 0x9fe8c8, 2.1));
  const sol = new T.DirectionalLight(0xffffff, 2.3);
  sol.position.set(-5, 13, 9); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 5;
  Object.assign(sol.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9 });
  cena.add(sol);

  const cor = (c, o) => new T.MeshStandardMaterial({ color: c, roughness: .55, ...o });
  const caixa = (l, a, p, m, r = .1) => {
    const x = new T.Mesh(new RoundedBoxGeometry(l, a, p, 4, r), m);
    x.castShadow = x.receiveShadow = true; return x;
  };
  const textura = (l, a, desenha) => {
    const k = document.createElement('canvas'); k.width = l; k.height = a; desenha(k.getContext('2d'), l, a);
    const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const texto = (x, f, c, s, a, b, al) => { x.font = f + ' Archivo, Arial, sans-serif'; x.fillStyle = c; x.textAlign = al || 'left'; x.fillText(s, a, b); };
  const bloco = (x, c, a, b, l, h, r) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, l, h, r); x.fill(); };
  const plano = (l, a, t) => new T.Mesh(new T.PlaneGeometry(l, a), new T.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false }));

  const chao = new T.Mesh(new T.PlaneGeometry(60, 60), new T.ShadowMaterial({ opacity: .15 }));
  chao.rotation.x = -Math.PI / 2; chao.position.y = -1.25; chao.receiveShadow = true; mundo.add(chao);

  // Esteira
  const base = caixa(10.4, .34, 2, cor(0x0b4a35), .15); base.position.set(0, -.55, 0); mundo.add(base);
  const riscos = textura(256, 64, (x, l, a) => { x.fillStyle = '#123f30'; x.fillRect(0, 0, l, a); x.fillStyle = '#2b7a5c'; x.fillRect(0, 0, 14, a); });
  riscos.wrapS = T.RepeatWrapping; riscos.repeat.set(16, 1);
  const lona = new T.Mesh(new T.PlaneGeometry(10.1, 1.6), cor(0xffffff, { map: riscos }));
  lona.rotation.x = -Math.PI / 2; lona.position.y = -.37; lona.receiveShadow = true; mundo.add(lona);
  for (const x of [-4.5, -2.3, 2.4]) for (const z of [-.7, .7]) { const p = caixa(.2, .8, .2, cor(0x0b4a35), .05); p.position.set(x, -.95, z); mundo.add(p); }

  // Máquina
  const maquina = new T.Group(); maquina.position.x = MAQUINA; mundo.add(maquina);
  const corpo = caixa(2.7, 2.7, 2.5, cor(0xffffff), .28); corpo.position.y = .85; maquina.add(corpo);
  for (const x of [-1.36, 1.36]) {
    const p = caixa(.12, 1.75, 1.9, cor(0x0b6848), .05); p.position.set(x, .5, 0);
    const q = caixa(.12, 1.45, 1.6, cor(0x05241a), .05); q.position.set(x * 1.02, .42, 0); maquina.add(p, q);
  }
  const telas = ['lendo...', 'conferido'].map((s, n) => textura(560, 500, (x, l, a) => {
    bloco(x, '#0b6848', 0, 0, l, a, 54); texto(x, '700 150px', '#fff', 'IA', l / 2, 205, 'center');
    texto(x, '600 60px', '#b9f5d9', s, l / 2, 305, 'center');
    bloco(x, '#0a4f38', 70, 370, l - 140, 34, 17); bloco(x, '#34d399', 70, 370, (l - 140) * (n ? 1 : .45), 34, 17);
  }));
  const visor = plano(2.05, 1.83, telas[0]); visor.position.set(0, .98, 1.27); maquina.add(visor);
  const luz = new T.Mesh(new T.SphereGeometry(.2, 24, 16), cor(0x34d399, { emissive: 0x34d399 })); luz.position.y = 2.42; maquina.add(luz);

  // Documentos: [antes, depois] da conferência
  const papeis = [
    (x, ok) => { texto(x, '700 62px', '#17191b', 'Nota fiscal', 40, 88); x.fillStyle = '#d5dad7'; for (const y of [130, 172]) x.fillRect(40, y, 360, 18);
      texto(x, '700 58px', '#17191b', 'R$ 420', 40, 262); if (ok) { bloco(x, '#0b6848', 270, 206, 190, 68, 18); texto(x, '600 42px', '#fff', 'certa', 365, 254, 'center'); } },
    (x, ok) => { texto(x, '700 62px', '#17191b', 'WhatsApp', 40, 88); bloco(x, '#d8f7c4', 40, 118, 380, 72, 20); texto(x, '500 38px', '#17191b', 'Ficou pronto?', 62, 167);
      if (ok) { bloco(x, '#0b6848', 130, 206, 330, 72, 20); texto(x, '600 38px', '#fff', 'Sim, às 17h', 160, 255); } },
    (x, ok) => { texto(x, '700 62px', '#17191b', 'Planilha', 40, 88);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) bloco(x, ok ? (j === 2 ? '#34d399' : '#cdeedd') : '#dfe3e1', 40 + j * 142, 118 + i * 56, 130, 44, 8); },
  ].map(f => {
    const g = new T.Group(), faces = [false, true].map(ok => textura(500, 310, x => f(x, ok))), frente = plano(1.7, 1.054, faces[0]);
    frente.position.z = .085; g.add(caixa(1.75, 1.12, .16, cor(0xffffff), .075), frente); mundo.add(g);
    return { g, faces, frente };
  });

  // Dashboard
  const painel = new T.Group(); painel.position.set(6.3, -.55, 0); mundo.add(painel); painel.add(caixa(3.5, .34, 2.5, cor(0xffffff), .14));
  const barras = [[.9, 0x2f7df6], [1.45, 0x2f7df6], [1.15, 0xff8a3d], [1.95, 0x2f7df6], [2.5, 0x34d399]].map(([a, c], i) => {
    const m = caixa(.46, 1, .62, cor(c), .06); m.position.set(-1.26 + i * .63, 0, -.25); painel.add(m); return { m, a };
  });
  const nome = plano(2.9, .5, textura(870, 150, (x, l) => texto(x, '700 104px', '#06231a', 'Dashboard', l / 2, 108, 'center')));
  nome.rotation.x = -Math.PI / 2; nome.position.set(0, .18, .82); painel.add(nome);

  // Enquadra a cena no espaço disponível, em qualquer tela
  const cantos = [[-5.3, -1.3, 1], [-5.3, .9, -1], [-1, 2.7, 1.2], [-1, 2.7, -1.2], [7.6, 2.7, -.6], [8.1, -.8, 1.3], [8.1, -.8, -1.3], [4.5, -1.2, 1.3], [9.3, -1.25, -1.2]].map(p => new T.Vector3(...p));
  let giro = .44;
  function ajusta() {
    const l = alvo.clientWidth, a = alvo.clientHeight; if (!l || !a) return;
    render.setSize(l, a);
    giro = l < 560 ? .78 : .5;
    camera.position.set(Math.sin(giro) * 16, 8.4, Math.cos(giro) * 16); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const q = cantos.map(p => p.clone().applyMatrix4(camera.matrixWorldInverse)), xs = q.map(p => p.x), ys = q.map(p => p.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const mx = Math.max((Math.max(...xs) - Math.min(...xs)) / 2 * 1.04, (Math.max(...ys) - Math.min(...ys)) / 2 * 1.08 * l / a), my = mx * a / l;
    Object.assign(camera, { left: cx - mx, right: cx + mx, top: cy + my, bottom: cy - my }); camera.updateProjectionMatrix();
    desenha();
  }

  let t = .1, mouseX = 0, mouseY = 0, tocando = false, visivel = true, antes = 0, quadro = 0;
  function desenha() {
    riscos.offset.x = -t * 16;
    let dentro = 0, impulso = 0;
    papeis.forEach(({ g, faces, frente }, i) => {
      const u = (t + i / 3) % 1, x = INICIO + (FIM - INICIO) * u, dist = Math.abs(x - MAQUINA);
      const e = suave(limita(u / .07)) * suave(limita((1 - u) / .09));
      g.scale.setScalar(Math.max(e * 1.32, .001));
      g.position.set(x, -.36 + .74 * e + (u > .87 ? Math.sin((u - .87) / .13 * Math.PI) * 1.1 : 0), 0);
      g.rotation.y = giro * (1 - suave(limita(1 - dist / 1.9)));
      frente.material.map = faces[x > MAQUINA ? 1 : 0];
      if (dist < 1) dentro = x > MAQUINA ? 2 : Math.max(dentro, 1);
      const d = (u + .03) % 1; impulso += Math.exp(-d * 14) * Math.sin(d * 42) * .32;
    });
    visor.material.map = telas[dentro === 2 ? 1 : 0];
    luz.material.emissiveIntensity = dentro ? 1.6 : .25;
    barras.forEach(({ m, a }, i) => { const h = a * (1 + impulso * (.6 + i * .12)); m.scale.y = h; m.position.y = .17 + h / 2; });
    render.render(cena, camera);
  }
  function passo(agora) {
    quadro = 0; if (!tocando || !visivel || document.hidden) return;
    t = (t + Math.min(agora - antes, 60) / PERIODO) % 1; antes = agora;
    mundo.rotation.y += (mouseX * .16 - mundo.rotation.y) * .07;
    mundo.rotation.x += (mouseY * .09 - mundo.rotation.x) * .07;
    desenha(); quadro = requestAnimationFrame(passo);
  }
  const continua = () => { if (!quadro && tocando && visivel && !document.hidden) { antes = performance.now(); quadro = requestAnimationFrame(passo); } };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouseX = e.clientX / innerWidth * 2 - 1; mouseY = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  document.addEventListener('visibilitychange', continua);
  new IntersectionObserver(([e]) => { visivel = e.isIntersecting; continua(); }).observe(alvo);
  alvo.append(render.domElement);
  new ResizeObserver(ajusta).observe(alvo); ajusta();
  return { toca(v) { tocando = v; continua(); }, posiciona(v) { t = v; desenha(); } };
}
