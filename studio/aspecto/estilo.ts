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
  .cu-abajo { display:grid; grid-auto-flow:column; grid-auto-columns:1fr; position:fixed; inset:auto 0 0; z-index:300; height:calc(60px + env(safe-area-inset-bottom)); padding-bottom:env(safe-area-inset-bottom); }
  .cu-abajo a { display:grid; place-items:center; font:700 17px/1 var(--texto); text-decoration:none; background:var(--graf); color:var(--papel); }
  .cu-abajo a[aria-current] { background:var(--ama); color:var(--graf); }
  .cu-abajo a:focus-visible { outline:3px solid var(--rojo); outline-offset:-4px; }
  [data-testid=studio-layout]:has(.cu-abajo) { padding-bottom:calc(60px + env(safe-area-inset-bottom)); box-sizing:border-box; }
}

/* ───── Mi web: el gestor del taller */
.mw { box-sizing:border-box; height:100%; min-height:100dvh; max-height:100dvh; overflow:auto; background:#fff; color:var(--graf); font:400 18px/1.4 var(--texto); -webkit-font-smoothing:antialiased; color-scheme:light; }
.con-barra .mw { min-height:0; max-height:none; }
.mw * { box-sizing:border-box; } :where(.mw) :where(h1,h2,p,ul,li,i,em) { margin:0; padding:0; list-style:none; font-style:normal; } :where(.mw) :where(small) { font-size:inherit; }
:where(.mw) :where(button,input,select,textarea) { font:inherit; color:inherit; border-radius:0; } :where(.mw) :where(button) { background:none; border:0; padding:0; text-align:left; cursor:pointer; } .mw a { color:inherit; }
.mw :is(a,button,input,select,textarea):focus-visible { outline:4px solid var(--graf); outline-offset:2px; } .mw h1:focus { outline:0; }
.mw__col { width:min(100% - 36px,600px); margin-inline:auto; }
.mw h1, .mw h2 { font-family:var(--rotulo); font-weight:850; font-stretch:74%; line-height:1.02; } .mw h1 { font-size:42px; } .mw h2 { font-size:28px; margin-top:16px; }
.mw__carga { padding:40px 18px; text-align:center; }
.mw__rot { background:var(--rojo); color:var(--papel); padding:18px 0 22px; } .mw__rot svg { width:60px; height:60px; display:block; margin:0 0 14px -4px; }
.mw__lista button { width:100%; min-height:84px; padding:10px 0; display:grid; grid-template-columns:34px minmax(0,1fr) 28px; gap:16px; align-items:center; border-bottom:1px solid var(--linea); }
.mw__lista svg { font-size:36px; } .mw__lista svg:first-child { color:var(--rojo); } .mw__lista b { display:block; font-size:21px; line-height:1.25; } .mw__lista small { display:block; color:var(--gris); line-height:1.3; }
.mw__lista em { display:inline-block; background:var(--ama); padding:2px 8px; font-size:16px; font-weight:600; } .mw__lista button:hover b { text-decoration:underline; text-underline-offset:4px; }
.mw__lista + .bt { margin-top:24px; } .mw__nota { padding:20px 0 36px; color:var(--gris); } .mw__nota :is(a,button) { display:block; min-height:44px; padding:10px 0; font-weight:600; color:var(--graf); text-decoration:underline; text-underline-offset:4px; }
.mw__cab { position:sticky; top:0; z-index:2; background:var(--rojo); color:var(--papel); } .mw__cab button { display:flex; align-items:center; gap:10px; width:min(100% - 36px,600px); min-height:60px; margin-inline:auto; font-weight:600; font-size:20px; } .mw__cab span { font-size:36px; line-height:1; margin-top:-6px; } .mw .mw__cab button:focus-visible { outline-color:var(--papel); outline-offset:-4px; }
main.mw__col:has(> h1) { display:grid; gap:18px; padding:26px 0 0; align-content:start; min-height:calc(100dvh - 60px); grid-auto-rows:max-content; }
.mw__dice { color:var(--gris); margin-top:-8px; }
.mw .bt { display:grid; place-items:center; width:100%; min-height:60px; padding:8px 20px; background:var(--rojo); color:var(--papel); font-weight:700; font-size:21px; text-align:center; text-decoration:none; } .mw .bt:hover { background:var(--hondo); } .mw .bt:disabled { background:var(--acero); color:var(--gris); cursor:default; }
.mw .bt--hueco { background:none; color:var(--graf); box-shadow:inset 0 0 0 2px var(--graf); } .mw .bt--hueco:hover { background:var(--graf); color:var(--papel); }
.liso { min-height:48px; justify-self:start; font-weight:600; text-decoration:underline; text-underline-offset:4px; }
.pie { position:sticky; bottom:0; z-index:1; display:grid; gap:10px; background:#fff; padding:12px 0 calc(16px + env(safe-area-inset-bottom)); align-self:end; }
.mw .mal { color:var(--hondo); font-weight:600; } .bien { background:var(--verde); color:#fff; padding:12px 16px; font-weight:600; } .nota { color:var(--gris); }
.ca { display:grid; gap:6px; min-width:0; } .ca label { font-weight:600; } .mw :is(input:not([type=file]),textarea,select) { width:100%; min-height:56px; padding:12px 14px; font-size:20px; background:#fff; border:2px solid var(--linea); appearance:none; } .mw input[type=date] { appearance:auto; } .mw [aria-invalid] { border-color:var(--rojo); } .mw ::placeholder { color:#6b686e; opacity:1; } .mw textarea { resize:vertical; }
.dos { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
.tres { display:grid; grid-template-columns:repeat(3,1fr); border:2px solid var(--graf); } .tres button { min-height:56px; padding:6px; text-align:center; font-weight:600; font-size:17px; line-height:1.15; } .tres button + button { border-left:2px solid var(--graf); } .tres [aria-pressed=true] { background:var(--graf); color:var(--papel); }
.dias > li { border-bottom:1px solid var(--linea); } .dias__b { width:100%; min-height:62px; padding:7px 0; display:grid; grid-template-columns:6.2em minmax(0,1fr); gap:8px; align-items:center; } .dias__b b { font-size:19px; } .dias__b[aria-expanded=true] span { visibility:hidden; }
.dias__ed { display:grid; gap:14px; padding:2px 0 14px; } .horas { display:flex; align-items:center; gap:10px; } .horas > span { flex:0 0 4.4em; font-weight:600; } .mw .horas select { width:auto; min-width:0; flex:1; max-width:150px; text-align:center; text-align-last:center; padding-inline:6px; }
.tar li { display:flex; justify-content:space-between; align-items:center; gap:16px; min-height:72px; border-bottom:1px solid var(--linea); } .tar :is(b,small) { display:block; } .tar small { color:var(--gris); }
.fo { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; } .fo li { position:relative; } .fo img, .fo__mas { width:100%; aspect-ratio:1; object-fit:cover; display:block; } .mw .fo__mas { display:grid; place-content:center; justify-items:center; text-align:center; border:2px dashed var(--linea); font-weight:600; font-size:16px; line-height:1.2; } .fo__mas b { font:850 40px/1 var(--rotulo); }
.mw .fo__x { position:absolute; top:0; right:0; width:44px; height:44px; background:var(--graf); color:var(--papel); font-size:28px; line-height:1; text-align:center; } .fo__p { display:grid; align-items:center; width:100%; min-height:44px; font-size:16px; line-height:1.15; } button.fo__p { font-weight:600; text-decoration:underline; }
.mo button { width:100%; display:grid; grid-template-columns:96px minmax(0,1fr); gap:16px; align-items:center; padding:12px 0; border-bottom:1px solid var(--linea); } .mo :is(img,i) { width:96px; height:96px; object-fit:cover; display:grid; place-items:center; background:var(--acero); font-size:16px; } .mo :is(b,small) { display:block; } .mo b { font-size:20px; line-height:1.2; } .mo small { color:var(--gris); } .mo button:hover b { text-decoration:underline; }

/* un día del horario, en una fila */
.di { display:flex; flex-wrap:wrap; align-items:center; gap:8px 12px; margin-bottom:-26px; padding-bottom:10px; border-bottom:1px solid var(--linea); font:400 15px/1.3 var(--texto); color:var(--graf); }
.di b { flex:0 0 5em; font-weight:600; } .di__h { display:inline-flex; align-items:center; gap:6px; }
.di > select { appearance:auto; } .di select { min-height:44px; padding:0 4px; font:inherit; color:inherit; background:#fff; border:1px solid var(--linea); } .di select:focus-visible { outline:3px solid var(--graf); outline-offset:1px; }
.di p { flex:1 0 100%; margin:0; color:var(--hondo); font-weight:600; }
`
