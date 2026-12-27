import rotulo from '../../public/fuentes/anybody-cuadrada.woff2'
import golos from '../../public/fuentes/golos-text.woff2'

/**
 * El panel vestido como la web: mismos colores y letras que src/styles/global.css.
 * Lo que empieza por [data-testid] o [data-ui] son piezas de Sanity: si una actualización les cambia el nombre, el panel sigue
 * funcionando y solo pierde ese retoque.
 */
export const CSS = `
@font-face { font-family:'Anybody Cuadrada'; src:url('${rotulo}') format('woff2'); font-weight:700 900; font-stretch:50% 150%; font-display:swap; }
@font-face { font-family:'Golos Text'; src:url('${golos}') format('woff2'); font-weight:400 900; font-display:swap; }
:root { --rojo:#cf1f2a; --hondo:#a51620; --papel:#f4f3f1; --acero:#e3e2de; --graf:#1c1b1e; --graf2:#2c2a2f; --gris:#5a585d; --linea:#8d8a90; --ama:#f5b41d; --verde:#1c6b43; --rotulo:'Anybody Cuadrada','Arial Narrow',sans-serif; --texto:'Golos Text',system-ui,sans-serif; }

/* barra de arriba */
[data-testid=studio-navbar] { background:var(--rojo) !important; min-height:60px; display:grid; align-items:center; border:0 !important; box-shadow:none !important; }
[data-testid=studio-navbar] [data-testid=global-perspective-menu-button], [data-testid=studio-navbar] [data-ui=ReleasesNav], [data-testid=studio-navbar] [data-testid=button-resources-menu], [data-testid=studio-navbar] [data-testid=new-document-button] { display:none !important; }
[data-testid=studio-navbar] button:not([data-ui=Avatar]) { background:transparent !important; box-shadow:none !important; color:var(--papel) !important; min-height:40px; --card-fg-color:var(--papel); --card-icon-color:var(--papel); --card-muted-fg-color:var(--papel); }
[data-testid=studio-navbar] button :is([data-ui=Text],[data-ui=Text] *,svg) { color:var(--papel) !important; font-weight:600; }
[data-testid=studio-navbar] button:focus-visible { outline:3px solid var(--papel); }
.cu-menu { display:flex; gap:4px; }
.cu-menu a { display:flex; align-items:center; min-height:44px; padding:0 16px; color:var(--papel); font:600 17px/1 var(--texto); text-decoration:none; white-space:nowrap; }
.cu-menu a > span { padding:7px 0; border-bottom:3px solid transparent; }
.cu-menu a[aria-current] > span { border-color:var(--papel); }
.cu-menu a:hover > span { border-color:var(--ama); }
.cu-menu a:focus-visible { outline:3px solid var(--papel); outline-offset:-3px; }
.cu-menu--lado { flex-direction:column; } .cu-menu--lado a { color:var(--graf); } .cu-menu--lado a[aria-current] > span { border-color:var(--rojo); }
.cu-abajo { display:none; }

/* formularios: rectos, con aire y letra de la web */
[data-testid=studio-layout] :is([data-ui=Card],[data-ui=Button],[data-ui=TextInput__presentation],[data-ui=PreviewCard],[data-ui=TextInput],textarea,input,select), [data-ui=Popover__wrapper], [data-ui=DialogCard] { border-radius:0 !important; }
[data-testid=document-panel-document-title] :is(h1,h2,[data-ui=Heading]), [data-testid=document-panel-document-title] { font-family:var(--rotulo) !important; font-weight:850 !important; font-stretch:74%; letter-spacing:0 !important; }
[data-testid=pane-header] [data-ui=Text], [data-testid=structure-tool-list-pane] [data-testid=pane-header] * { font-weight:700; }

[data-testid=field-actions-trigger], [data-testid=document-perspective-list] { display:none !important; }
[data-testid=studio-layout] :is([data-selected],[aria-current=page],[data-pressed])[data-ui=PreviewCard] { background:var(--ama) !important; }
[data-testid=studio-layout] :is([data-selected],[data-pressed])[data-ui=PreviewCard] :is(*) { color:var(--graf) !important; }
[data-testid=action-publicar]:not([data-disabled=true]) { background:var(--rojo) !important; box-shadow:none !important; } [data-testid=action-publicar]:not([data-disabled=true]):hover { background:var(--hondo) !important; }
[data-testid=action-publicar] { min-height:52px; padding-inline:14px; }
@media (min-width:60rem) { [data-testid=form-view] { zoom:1.15; } }

@media (max-width:59.99rem) {
  .cu-abajo { display:grid; grid-template-columns:1fr 1fr; position:fixed; inset:auto 0 0; z-index:300; height:calc(60px + env(safe-area-inset-bottom)); padding-bottom:env(safe-area-inset-bottom); }
  .cu-abajo a { display:grid; place-items:center; font:700 17px/1 var(--texto); text-decoration:none; background:var(--graf); color:var(--papel); }
  .cu-abajo a[aria-current] { background:var(--ama); color:var(--graf); }
  .cu-abajo a:focus-visible { outline:3px solid var(--rojo); outline-offset:-4px; }
  [data-testid=studio-layout] { padding-bottom:calc(60px + env(safe-area-inset-bottom)); box-sizing:border-box; }
}

/* ───── Mi web */
.mw { box-sizing:border-box; height:100%; overflow:auto; background:var(--papel); color:var(--graf); font:400 17px/1.45 var(--texto); container-type:inline-size; -webkit-font-smoothing:antialiased; }
.mw *, .mw *::before { box-sizing:border-box; } :where(.mw) :where(h1,h2,p,ul,li,i) { margin:0; padding:0; list-style:none; font-style:normal; }
:where(.mw) :where(a) { color:inherit; text-decoration:none; } .mw a:focus-visible { outline:4px solid var(--graf); outline-offset:-4px; }
.mw h1, .mw h2, .mw__n { font-family:var(--rotulo); font-weight:850; font-stretch:74%; }
.mw__alto { display:grid; }
.mw__rot { background:var(--rojo); color:var(--papel); padding:clamp(24px,4cqi,56px); display:flex; flex-direction:column; justify-content:space-between; gap:32px; }
.mw__rot h1 { font-size:clamp(44px,8.6cqi,150px); line-height:.94; text-transform:uppercase; }
.mw__rot p { font-size:clamp(18px,1.5cqi,22px); max-width:30em; }
.mw__rot a { text-decoration:underline; text-decoration-thickness:2px; text-underline-offset:4px; font-weight:600; } .mw__rot a:focus-visible { outline-color:var(--papel); outline-offset:3px; }
.mw__mesa { overflow:clip; padding:clamp(12px,2.4cqi,32px); }
.mesa { position:relative; aspect-ratio:1; width:100%; container-type:inline-size; }
.srv { --u:calc(100cqi / 24); position:absolute; left:calc(var(--px)*var(--u)); top:calc(var(--py)*var(--u)); width:calc(var(--pw)*var(--u)); height:calc(var(--ph)*var(--u)); }
.srv::before { content:''; position:absolute; inset:-4px; }
.srv > :is(.o,.s) { position:absolute; left:calc((var(--x) - var(--px))*var(--u)); top:calc((var(--y) - var(--py))*var(--u)); width:calc(var(--w)*var(--u)); height:calc(var(--h)*var(--u)); background:no-repeat var(--bx) var(--by) / var(--bw) var(--bh); transition:transform .4s cubic-bezier(.16,1,.3,1); }
.srv > .s { pointer-events:none; } .srv > .o { z-index:1; } .srv.quita > .o { opacity:.25; }
.srv > .etq { position:absolute; z-index:4; left:0; top:calc(100% - 14px); padding:4px 9px; background:var(--graf); color:var(--papel); font-size:15px; font-weight:600; line-height:1.3; white-space:nowrap; opacity:0; pointer-events:none; }
.srv--dcha > .etq { left:auto; right:0; } .srv--abajo > .etq { top:auto; bottom:calc(100% - 14px); }
.srv:hover, .srv:focus-visible { z-index:5; } .srv:hover > .o, .srv:focus-visible > .o { transform:translateY(-1.1cqi) scale(1.045); } .srv:hover > .etq, .srv:focus-visible > .etq { opacity:1; }
.mw__trab { display:none; }
.mw__cuad { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); }
.cd { position:relative; display:flex; flex-direction:column; justify-content:space-between; gap:20px; min-height:clamp(260px,33cqi,560px); padding:clamp(18px,2.4cqi,34px); overflow:hidden; min-width:0; }
.cd h2 { font-size:clamp(28px,3.1cqi,48px); line-height:1.03; text-wrap:balance; } .cd p { max-width:32em; } .cd__pie { display:flex; flex-wrap:wrap; gap:6px 16px; align-items:center; justify-content:space-between; }
.cd__ir { font-weight:600; border-bottom:2px solid; } .cd:hover .cd__ir { border-bottom-width:4px; margin-bottom:-2px; }
.cd--rojo { background:var(--rojo); color:var(--papel); } .cd--rojo:focus-visible, .cd--graf:focus-visible { outline-color:var(--ama) !important; } .cd--ama { background:var(--ama); } .cd--acero { background:var(--acero); } .cd--graf { background:var(--graf); color:var(--papel); } .cd--papel { background:#fff; }
.cd__bor { background:var(--ama); color:var(--graf); padding:4px 9px; font-size:15px; font-weight:600; } .cd--ama .cd__bor { background:var(--graf); color:var(--papel); }
.cd--fin { grid-column:1/-1; min-height:0; } .cd--fin .mw__n { font-size:clamp(40px,17.8cqi,400px); line-height:.9; white-space:nowrap; }
.op { display:grid; grid-template-columns:repeat(30,1fr); gap:clamp(1px,.25cqi,4px); } .op i { aspect-ratio:1; background:var(--graf); } .op i.no { background:transparent; box-shadow:inset 0 0 0 1.5px var(--graf); }
.rj { display:grid; grid-template-columns:1.6em 1fr; gap:6px 10px; align-items:center; font-weight:600; font-size:15px; } .rj div { position:relative; height:clamp(12px,1.7cqi,24px); background:rgb(28 27 30/.1); } .rj i { position:absolute; inset-block:0; background:var(--rojo); } .rj .hoy { background:rgb(28 27 30/.25); }
.km { display:flex; align-items:flex-end; gap:4px; } .km i { flex:0 1 auto; aspect-ratio:1; background:var(--papel); } .km i.no { background:transparent; box-shadow:inset 0 0 0 2px var(--papel); }
.ft { display:grid; grid-template-columns:repeat(3,1fr); gap:6px; } .ft img, .ft i { width:100%; aspect-ratio:1; object-fit:cover; display:block; } .ft i { border:2px dashed var(--linea); display:grid; place-items:center; font:850 34px/1 var(--rotulo); color:var(--gris); }
.cd--ama .ft i { border-color:var(--graf); color:var(--graf); } .ft i.sin { border-style:solid; font:600 15px/1.2 var(--texto); }
.cd--rojo .ft i { border-color:var(--papel); color:var(--papel); }
.rd { display:flex; flex-wrap:wrap; gap:8px; } .rd span { padding:7px 12px; background:var(--papel); color:var(--graf); font-weight:600; } .rd .no { background:transparent; color:var(--papel); box-shadow:inset 0 0 0 2px var(--linea); font-weight:400; }
.sc { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; max-width:260px; } .sc i { aspect-ratio:1; background:var(--rojo); } .sc .no { background:transparent; box-shadow:inset 0 0 0 2px var(--linea); }
.mw__error { background:var(--ama); padding:12px 24px; font-weight:600; }
@container (min-width:60rem) { .mw__alto { grid-template-columns:repeat(2,minmax(0,1fr)); } .mw__cuad { grid-template-columns:repeat(3,minmax(0,1fr)); } }
@container (max-width:44rem) {
  .cd { min-height:0; aspect-ratio:auto; } .mw__cuad { grid-template-columns:minmax(0,1fr); }
  .mw__trab { display:block; border-top:3px solid var(--graf); margin:0 16px 24px; }
  .mw__trab a { display:grid; grid-template-columns:48px 1fr auto; gap:12px; align-items:center; min-height:60px; border-bottom:1px solid var(--linea); font-weight:600; } .mw__trab span:last-child { font-weight:400; color:var(--gris); }
}
@media (prefers-reduced-motion:reduce) { .srv > * { transition:none !important; } }
.pz { width:100%; height:100%; object-fit:contain; display:block; }
`
