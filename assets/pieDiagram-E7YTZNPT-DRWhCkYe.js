import{t as e}from"./chunk-JWPE2WC7-lyVFiTB8.js";import{Fn as t,Jn as v,Ln as y,Lt as i,Nn as a,On as o,Pn as s,Rn as c,Sn as l,Tn as u,Vt as d,Xn as f,jn as p,qn as m,sr as h,ur as g,xn as _}from"./mermaid.core-C8l8zy1Q.js";import{n}from"./mermaid-parser.core-e6btfPHw.js";import{r}from"./d3-scale-BonsIQ0H.js";var b=a.pie,x={sections:new Map,showData:!1,config:b},S=x.sections,C=x.showData,w=structuredClone(b),T={getConfig:g(()=>structuredClone(w),`getConfig`),clear:g(()=>{S=new Map,C=x.showData,o()},`clear`),setDiagramTitle:f,getDiagramTitle:c,setAccTitle:v,getAccTitle:t,setAccDescription:m,getAccDescription:s,addSection:g(({label:e,value:t})=>{if(t<0)throw Error(`"${e}" has invalid value: ${t}. Negative values are not allowed in pie charts. All slice values must be >= 0.`);S.has(e)||(S.set(e,t),h.debug(`added new section: ${e}, with value: ${t}`))},`addSection`),getSections:g(()=>S,`getSections`),setShowData:g(e=>{C=e},`setShowData`),getShowData:g(()=>C,`getShowData`)},E=g((t,v)=>{e(t,v),v.setShowData(t.showData),t.sections.map(v.addSection)},`populateDb`),D={parse:g(async e=>{let t=await n(`pie`,e);h.debug(t),E(t,T)},`parse`)},O=g(e=>`
  .pieCircle{
    stroke: ${e.pieStrokeColor};
    stroke-width : ${e.pieStrokeWidth};
    opacity : ${e.pieOpacity};
  }
  .pieCircle.highlighted{
    scale: 1.05;
    opacity: 1;
  }
  .pieCircle.highlightedOnHover:hover{
    transition-duration: 250ms;
    scale: 1.05;
    opacity: 1;
  }
  .pieOuterCircle{
    stroke: ${e.pieOuterStrokeColor};
    stroke-width: ${e.pieOuterStrokeWidth};
    fill: none;
  }
  .pieTitleText {
    text-anchor: middle;
    font-size: ${e.pieTitleTextSize};
    fill: ${e.pieTitleTextColor};
    font-family: ${e.fontFamily};
  }
  .slice {
    font-family: ${e.fontFamily};
    fill: ${e.pieSectionTextColor};
    font-size:${e.pieSectionTextSize};
    // fill: white;
  }
  .legend text {
    fill: ${e.pieLegendTextColor};
    font-family: ${e.fontFamily};
    font-size: ${e.pieLegendTextSize};
  }
`,`getStyles`),k=g(e=>{let t=[...e.values()].reduce((e,t)=>e+t,0),v=[...e.entries()].map(([e,t])=>({label:e,value:t})).filter(e=>e.value/t*100>=1);return u().value(e=>e.value).sort(null)(v)},`createPieArcs`),A={parser:D,db:T,renderer:{draw:g((e,t,v,a)=>{h.debug(`rendering pie chart
`+e);let o=a.db,s=y(),c=i(o.getConfig(),s.pie),u=_(t),f=u.append(`g`);f.attr(`transform`,`translate(225,225)`);let{themeVariables:m}=s,[g]=d(m.pieOuterStrokeWidth);g??=2;let n=c.legendPosition,b=c.textPosition,x=c.donutHole>0&&c.donutHole<=.9?c.donutHole:0,S=l().innerRadius(x*185).outerRadius(185),C=l().innerRadius(185*b).outerRadius(185*b),w=f.append(`g`);w.append(`circle`).attr(`cx`,0).attr(`cy`,0).attr(`r`,185+g/2).attr(`class`,`pieOuterCircle`);let T=o.getSections(),E=k(T),D=[m.pie1,m.pie2,m.pie3,m.pie4,m.pie5,m.pie6,m.pie7,m.pie8,m.pie9,m.pie10,m.pie11,m.pie12],O=0;T.forEach(e=>{O+=e});let A=E.filter(e=>(e.data.value/O*100).toFixed(0)!==`0`),j=r(D).domain([...T.keys()]);w.selectAll(`mySlices`).data(A).enter().append(`path`).attr(`d`,S).attr(`fill`,e=>j(e.data.label)).attr(`class`,e=>{let t=`pieCircle`;return c.highlightSlice===`hover`?t+=` highlightedOnHover`:c.highlightSlice===e.data.label&&(t+=` highlighted`),t}),w.selectAll(`mySlices`).data(A).enter().append(`text`).text(e=>(e.data.value/O*100).toFixed(0)+`%`).attr(`transform`,e=>`translate(`+C.centroid(e)+`)`).style(`text-anchor`,`middle`).attr(`class`,`slice`);let M=f.append(`text`).text(o.getDiagramTitle()).attr(`x`,0).attr(`y`,-200).attr(`class`,`pieTitleText`),N=[...T.entries()].map(([e,t])=>({label:e,value:t})),P=f.selectAll(`.legend`).data(N).enter().append(`g`).attr(`class`,`legend`);P.append(`rect`).attr(`width`,18).attr(`height`,18).style(`fill`,e=>j(e.label)).style(`stroke`,e=>j(e.label)),P.append(`text`).attr(`x`,22).attr(`y`,14).text(e=>o.getShowData()?`${e.label} [${e.value}]`:e.label);let F=Math.max(...P.selectAll(`text`).nodes().map(e=>e?.getBoundingClientRect().width??0)),I=450,L=490,R=N.length*22;switch(n){case`center`:P.attr(`transform`,(e,t)=>{let v=22*N.length/2,y=-F/2-22,i=t*22-v;return`translate(`+y+`,`+i+`)`});break;case`top`:I+=R,P.attr(`transform`,(e,t)=>`translate(${-F/2-22}, ${t*22-185})`),w.attr(`transform`,()=>`translate(0, ${R+22})`);break;case`bottom`:I+=R,P.attr(`transform`,(e,t)=>{let v=-F/2-22,y=t*22- -207;return`translate(`+v+`,`+y+`)`});break;case`left`:L+=22+F,P.attr(`transform`,(e,t)=>{let v=22*N.length/2;return`translate(-207,`+(t*22-v)+`)`}),w.attr(`transform`,()=>`translate(${F+18+4}, 0)`);break;default:L+=22+F,P.attr(`transform`,(e,t)=>{let v=22*N.length/2;return`translate(216,`+(t*22-v)+`)`})}let z=M.node()?.getBoundingClientRect().width??0,B=225-z/2,V=225+z/2,H=Math.min(0,B),U=Math.max(L,V)-H;u.attr(`viewBox`,`${H} 0 ${U} ${I}`),p(u,I,U,c.useMaxWidth)},`draw`)},styles:O};export{A as diagram};