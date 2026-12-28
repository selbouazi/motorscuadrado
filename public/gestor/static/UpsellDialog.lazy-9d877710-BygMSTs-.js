import{Ca as e,Eu as d,Gx as n,bb as r,cl as i,cy as a,dy as o,el as s,rl as c,ss as l,wb as u}from"./sanity-BGmDkLIF.js";import{t}from"./UpsellDescriptionSerializer-4ac6658b-BE4lgHkS.js";var f=n(),p=u(),m=o(s).withConfig({displayName:`StyledButton`,componentId:`sc-rev4e1-0`})(({theme:e})=>{let{space:n}=a(e);return`
      position: absolute;
      top: ${n[3]}px;
      right: ${n[3]}px;
      z-index: 20;
      background: transparent;
      border-radius: 9999px;
      box-shadow: none;
      color: ${d.hex};
      --card-fg-color: ${d.hex};
      :hover {
        --card-fg-color: ${d.hex};
      }
    `}),h=o.img.withConfig({displayName:`Image`,componentId:`sc-rev4e1-1`})`object-fit:cover;width:100%;height:100%;height:200px;`;function g(d){let n=f.c(29),{data:a,open:o,onClose:s,onPrimaryClick:u,onSecondaryClick:g,interpolation:_}=d,v;if(!a||!(o===void 0||o))return null;n[0]!==a.secondaryButton||n[1]!==g?(v=a.secondaryButton?.text?{text:a.secondaryButton.text,mode:`bleed`,tone:`default`,iconRight:l,...a.secondaryButton.url&&{target:`_blank`,rel:`noopener noreferrer`,as:`a`,href:a.secondaryButton.url},onClick:g}:void 0,n[0]=a.secondaryButton,n[1]=g,n[2]=v):v=n[2];let y=a.ctaButton?.text,b,x,S,C,w;n[3]===a.ctaButton.url?b=n[4]:(b=a.ctaButton.url&&{target:`_blank`,rel:`noopener noreferrer`,as:`a`,href:a.ctaButton.url},n[3]=a.ctaButton.url,n[4]=b),n[5]!==u||n[6]!==y||n[7]!==b?(x={text:y,mode:`default`,tone:`default`,...b,onClick:u},n[5]=u,n[6]=y,n[7]=b,n[8]=x):x=n[8],n[9]!==v||n[10]!==x?(S={cancelButton:v,confirmButton:x},n[9]=v,n[10]=x,n[11]=S):S=n[11],n[12]===s?C=n[13]:(C=p.jsx(m,{icon:r,mode:`bleed`,tone:`default`,onClick:s,tabIndex:-1,tooltipProps:null}),n[12]=s,n[13]=C),n[14]===a.image?w=n[15]:(w=a.image&&p.jsx(h,{src:a.image.asset.url,alt:a.image.asset.altText??``}),n[14]=a.image,n[15]=w);let T=a.image?2:0,E=a.image?0:4,D,O,k;return n[16]!==a.descriptionText||n[17]!==_?(D=p.jsx(i,{gap:4,paddingBottom:2,flexDirection:`column`,children:p.jsx(t,{blocks:a.descriptionText,interpolation:_})}),n[16]=a.descriptionText,n[17]=_,n[18]=D):D=n[18],n[19]!==D||n[20]!==T||n[21]!==E?(O=p.jsx(c,{padding:3,marginTop:T,paddingTop:E,children:D}),n[19]=D,n[20]=T,n[21]=E,n[22]=O):O=n[22],n[23]!==s||n[24]!==O||n[25]!==S||n[26]!==C||n[27]!==w?(k=p.jsxs(e,{id:`upsell-dialog`,onClose:s,onClickOutside:s,__unstable_hideCloseButton:!0,bodyHeight:`100%`,padding:!1,zOffset:800,footer:S,children:[C,w,O]}),n[23]=s,n[24]=O,n[25]=S,n[26]=C,n[27]=w,n[28]=k):k=n[28],k}export{g as default};