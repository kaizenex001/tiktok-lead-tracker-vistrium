"use client";

import dynamic from "next/dynamic";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { MeshPhongMaterial } from "three";
import type { GlobeMethods } from "react-globe.gl";

const Globe = dynamic(() => import("react-globe.gl"), { ssr: false });
type Point = { id:string; name:string; type:"agency"|"brand"; lat:number; lng:number; score:number };
const DEVELOPMENT_ONLY_POINTS:Point[]=[
  {id:"london",name:"Northstar Commerce",type:"agency",lat:51.5072,lng:-.1276,score:92},
  {id:"manila",name:"Harbor Goods",type:"brand",lat:14.5995,lng:120.9842,score:88},
  {id:"new-york",name:"Signal House",type:"agency",lat:40.7128,lng:-74.006,score:84},
];

export type GlobeViewportHandle={zoomIn():void;zoomOut():void;reset():void};
export const GlobeViewport=forwardRef<GlobeViewportHandle,{rotating:boolean}>(function GlobeViewport({rotating},ref){
  const host=useRef<HTMLDivElement>(null);const globe=useRef<GlobeMethods|undefined>(undefined);
  const[size,setSize]=useState({width:640,height:640});const[supported,setSupported]=useState<boolean|null>(null);const[light,setLight]=useState(false);
  useEffect(()=>{const canvas=document.createElement("canvas");setSupported(Boolean(canvas.getContext("webgl2")||canvas.getContext("webgl")));const update=()=>setLight(document.documentElement.dataset.theme==="light");update();const observer=new MutationObserver(update);observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});return()=>observer.disconnect()},[]);
  useEffect(()=>{if(!host.current)return;const observer=new ResizeObserver(([entry])=>setSize({width:Math.max(260,entry.contentRect.width),height:Math.max(260,entry.contentRect.height)}));observer.observe(host.current);return()=>observer.disconnect()},[]);
  useEffect(()=>{const controls=globe.current?.controls();if(!controls)return;const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;controls.autoRotate=rotating&&!reduced;controls.autoRotateSpeed=.35;controls.enableDamping=true;controls.minDistance=130;controls.maxDistance=380},[rotating,supported]);
  useImperativeHandle(ref,()=>({zoomIn(){const p=globe.current?.pointOfView();if(p)globe.current?.pointOfView({...p,altitude:Math.max(.8,p.altitude-.25)},350)},zoomOut(){const p=globe.current?.pointOfView();if(p)globe.current?.pointOfView({...p,altitude:Math.min(4,p.altitude+.25)},350)},reset(){globe.current?.pointOfView({lat:18,lng:20,altitude:2.15},500)}}),[]);
  const material=useMemo(()=>new MeshPhongMaterial({color:light?0xb8dce0:0x08233a,emissive:light?0x18383c:0x03111d,shininess:18,transparent:false}),[light]);
  if(supported===false)return <div className="globeFallback" role="status"><b>WebGL unavailable</b><p>Use the accessible lead list or Table view.</p></div>;
  return <div ref={host} className="realGlobe" aria-label="Interactive globe showing three development fixture leads">
    {supported===null?<div className="globeLoading">Preparing globe…</div>:<Globe ref={globe} width={size.width} height={size.height} backgroundColor="rgba(0,0,0,0)" globeMaterial={material} showGraticules showAtmosphere atmosphereColor={light?"#007c80":"#65d9ff"} atmosphereAltitude={.15} pointsData={DEVELOPMENT_ONLY_POINTS} pointLat="lat" pointLng="lng" pointColor={(item)=>((item as Point).type==="agency"?"#25f4ee":"#fe2c55")} pointAltitude={.025} pointRadius={(item)=>((item as Point).type==="agency"?.42:.52)} pointResolution={12} pointLabel={(item)=>{const p=item as Point;return `${p.name} · ${p.type} · ${p.score} confidence`}} onPointClick={(item)=>{const p=item as Point;globe.current?.pointOfView({lat:p.lat,lng:p.lng,altitude:1.6},700)}} htmlElementsData={DEVELOPMENT_ONLY_POINTS} htmlLat="lat" htmlLng="lng" htmlAltitude={.04} htmlElement={(item)=>{const p=item as Point;const marker=document.createElement("button");marker.className=`webglMarker ${p.type}`;marker.type="button";marker.title=`${p.name}, ${p.type}, ${p.score} confidence`;marker.setAttribute("aria-label",marker.title);marker.textContent=p.type==="agency"?"A":"B";return marker}} onGlobeReady={()=>{globe.current?.pointOfView({lat:18,lng:20,altitude:2.15},0);const controls=globe.current?.controls();if(controls){controls.autoRotate=rotating&&!matchMedia("(prefers-reduced-motion: reduce)").matches;controls.autoRotateSpeed=.35}}}/>} 
  </div>;
});
