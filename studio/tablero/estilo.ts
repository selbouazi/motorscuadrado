/** Colores y letra de la web, sin depender del tema claro u oscuro del panel. */
export const CSS = `
.mt { box-sizing:border-box; height:100%; overflow:auto; background:var(--acero); color:var(--graf); font:400 16px/1.45 var(--texto); display:flex; flex-direction:column; }
.mt *, .mt *::before { box-sizing:border-box; }
:where(.mt) :where(button,input,textarea,select) { font:inherit; color:inherit; }
.mt button { cursor:pointer; }
.mt :focus-visible { outline:3px solid var(--graf); outline-offset:2px; }
.mt h1, .mt h2, .mt h3, .mt p { margin:0; }
.mt__cab { background:var(--ama); color:var(--graf); padding:18px clamp(14px,2.4vw,28px); display:flex; flex-wrap:wrap; gap:14px 34px; align-items:center; }
.mt h1, .mt h2, .mt__nums dd { font-family:var(--rotulo); font-weight:850; font-stretch:74%; }
.mt__cab h1 { font-size:clamp(34px,4vw,56px); line-height:1; margin-right:auto; }
.mt__nums { display:flex; flex-wrap:wrap; gap:6px 26px; margin:0; }
.mt__nums div { display:flex; align-items:baseline; gap:7px; } .mt__nums dt { order:2; } .mt__nums dd { margin:0; font-size:34px; line-height:1; }
.mt__b { display:inline-flex; align-items:center; justify-content:center; min-height:44px; padding:8px 14px; border:2px solid var(--graf); background:transparent; font-weight:600; line-height:1.15; text-decoration:none; color:var(--graf); text-align:center; }
.mt__b:hover { background:var(--graf); color:var(--papel); }
.mt__b--si { background:var(--rojo); border-color:var(--rojo); color:var(--papel); } .mt__b--si:hover { background:var(--hondo); border-color:var(--hondo); }
.mt__cab .mt__b { background:var(--graf); color:var(--papel); min-height:52px; padding-inline:22px; font-size:17px; } .mt__cab .mt__b:hover { background:var(--rojo); border-color:var(--rojo); }
.mt__b[disabled] { opacity:.5; cursor:default; }
.mt__cols { flex:1 0 auto; display:grid; grid-template-columns:repeat(5,minmax(228px,1fr)); gap:12px; padding:16px clamp(14px,2.4vw,28px) 24px; align-items:stretch; overflow-x:auto; }
.mt__col { min-width:0; display:flex; flex-direction:column; gap:10px; padding:2px; border-radius:0; }
.mt__col h2 { display:flex; justify-content:space-between; font-size:24px; line-height:1.1; padding-bottom:8px; border-bottom:3px solid var(--graf); }
.mt__col.sobre { background:#d3d1cb; }
.mt__vacia { color:var(--gris); padding:6px 0; }
.mt__f { background:var(--papel); padding:14px; display:grid; gap:9px; }
.mt__f[draggable=true] { cursor:grab; }
.mt__f h3 { font-size:17px; line-height:1.2; font-weight:700; overflow-wrap:anywhere; }
.mt__f h3 a { color:inherit; text-decoration:none; } .mt__f h3 a:hover { text-decoration:underline; }
.mt__quien { color:var(--gris); }
.mt__que { display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
.mt__tags { display:flex; flex-wrap:wrap; gap:6px; } .mt__tags span { padding:3px 8px; font-size:13px; font-weight:600; background:var(--acero); }
.mt__tags .ama { background:var(--ama); } .mt__tags .verde { background:var(--verde); color:#fff; } .mt__tags .rojo { background:var(--rojo); color:#fff; }
.mt__acc { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; } .mt__acc .mt__b--si, .mt__acc .ancho { grid-column:1/-1; }
.mt__acc .mt__b { padding-inline:8px; font-size:14px; }
.mt__acc details { grid-column:1/-1; } .mt__acc summary { cursor:pointer; min-height:36px; display:flex; align-items:center; justify-content:center; font-size:14px; color:var(--gris); text-decoration:underline; }
.mt__acc details select { width:100%; min-height:44px; border:2px solid var(--graf); background:var(--papel); padding:6px 8px; }
.mt__pie { padding:14px clamp(14px,2.4vw,28px) 22px; display:flex; flex-wrap:wrap; gap:8px 20px; align-items:center; justify-content:space-between; color:var(--gris); }
.mt__aviso { background:var(--ama); padding:12px clamp(14px,2.4vw,28px); font-weight:600; display:flex; gap:16px; justify-content:space-between; align-items:center; }
.mt dialog { margin:auto; border:0; padding:24px; background:var(--papel); color:var(--graf); width:min(560px,calc(100vw - 24px)); max-height:calc(100dvh - 24px); overflow:auto; } .mt dialog::backdrop { background:rgb(28 27 30/.6); }
.mt dialog form { display:grid; gap:14px; } .mt dialog h2 { font-size:32px; line-height:1.05; }
.mt label { display:grid; gap:5px; font-weight:600; } .mt__dos { display:grid; gap:14px; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); }
.mt dialog :is(input,textarea,select) { width:100%; min-height:46px; padding:9px 12px; border:2px solid var(--graf); border-radius:0; background:#fff; font-weight:400; font-size:16px; }
.mt__fin { display:flex; flex-wrap:wrap; gap:10px; }
@media (max-width:1180px) { .mt__cols { grid-template-columns:repeat(5,min(290px,82vw)); scroll-snap-type:x proximity; } .mt__col { scroll-snap-align:start; scroll-margin-left:14px; } }
`
