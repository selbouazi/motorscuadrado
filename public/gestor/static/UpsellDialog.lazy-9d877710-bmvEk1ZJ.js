import{Qc as e,Sb as t,Ux as n,as as r,ly as i,ol as a,oy as o,tl as s,vb as c,wu as l,xa as u}from"./sanity-gZEIbLse.js";import{t as d}from"./UpsellDescriptionSerializer-4ac6658b-BVArj5f5.js";var f=n(),p=t(),m=i(e).withConfig({displayName:`StyledButton`,componentId:`sc-rev4e1-0`})(({theme:e})=>{let{space:t}=o(e);return`
      position: absolute;
      top: ${t[3]}px;
      right: ${t[3]}px;
      z-index: 20;
      background: transparent;
      border-radius: 9999px;
      box-shadow: none;
      color: ${l.hex};
      --card-fg-color: ${l.hex};
      :hover {
        --card-fg-color: ${l.hex};
      }
    `}),h=i.img.withConfig({displayName:`Image`,componentId:`sc-rev4e1-1`})`object-fit:cover;width:100%;height:100%;height:200px;`;function g(e){let t=f.c(29),{data:n,open:i,onClose:o,onPrimaryClick:l,onSecondaryClick:g,interpolation:_}=e,v;if(!n||!(i===void 0||i))return null;t[0]!==n.secondaryButton||t[1]!==g?(v=n.secondaryButton?.text?{text:n.secondaryButton.text,mode:`bleed`,tone:`default`,iconRight:r,...n.secondaryButton.url&&{target:`_blank`,rel:`noopener noreferrer`,as:`a`,href:n.secondaryButton.url},onClick:g}:void 0,t[0]=n.secondaryButton,t[1]=g,t[2]=v):v=t[2];let y=n.ctaButton?.text,b,x,S,C,w;t[3]===n.ctaButton.url?b=t[4]:(b=n.ctaButton.url&&{target:`_blank`,rel:`noopener noreferrer`,as:`a`,href:n.ctaButton.url},t[3]=n.ctaButton.url,t[4]=b),t[5]!==l||t[6]!==y||t[7]!==b?(x={text:y,mode:`default`,tone:`default`,...b,onClick:l},t[5]=l,t[6]=y,t[7]=b,t[8]=x):x=t[8],t[9]!==v||t[10]!==x?(S={cancelButton:v,confirmButton:x},t[9]=v,t[10]=x,t[11]=S):S=t[11],t[12]===o?C=t[13]:(C=p.jsx(m,{icon:c,mode:`bleed`,tone:`default`,onClick:o,tabIndex:-1,tooltipProps:null}),t[12]=o,t[13]=C),t[14]===n.image?w=t[15]:(w=n.image&&p.jsx(h,{src:n.image.asset.url,alt:n.image.asset.altText??``}),t[14]=n.image,t[15]=w);let T=n.image?2:0,E=n.image?0:4,D,O,k;return t[16]!==n.descriptionText||t[17]!==_?(D=p.jsx(a,{gap:4,paddingBottom:2,flexDirection:`column`,children:p.jsx(d,{blocks:n.descriptionText,interpolation:_})}),t[16]=n.descriptionText,t[17]=_,t[18]=D):D=t[18],t[19]!==D||t[20]!==T||t[21]!==E?(O=p.jsx(s,{padding:3,marginTop:T,paddingTop:E,children:D}),t[19]=D,t[20]=T,t[21]=E,t[22]=O):O=t[22],t[23]!==o||t[24]!==O||t[25]!==S||t[26]!==C||t[27]!==w?(k=p.jsxs(u,{id:`upsell-dialog`,onClose:o,onClickOutside:o,__unstable_hideCloseButton:!0,bodyHeight:`100%`,padding:!1,zOffset:800,footer:S,children:[C,w,O]}),t[23]=o,t[24]=O,t[25]=S,t[26]=C,t[27]=w,t[28]=k):k=t[28],k}export{g as default};