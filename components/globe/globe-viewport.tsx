"use client";

import dynamic from "next/dynamic";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { GlobeMethods } from "react-globe.gl";
import type { Lead } from "@/lib/leads";

const Globe = dynamic(() => import("react-globe.gl"), { ssr: false });
export type GlobeViewportHandle = { zoomIn():void; zoomOut():void; reset():void };
type Props = { rotating:boolean; points:Lead[]; selectedId?:string; onSelect:(lead:Lead)=>void };

export const GlobeViewport = forwardRef<GlobeViewportHandle,Props>(function GlobeViewport({rotating,points,selectedId,onSelect},ref) {
  const host=useRef<HTMLDivElement>(null); const globe=useRef<GlobeMethods|undefined>(undefined);
  const [size,setSize]=useState({width:640,height:640}); const [supported,setSupported]=useState<boolean|null>(null); const [light,setLight]=useState(false);
  useEffect(()=>{const canvas=document.createElement("canvas");setSupported(Boolean(canvas.getContext("webgl2")||canvas.getContext("webgl")));const update=()=>setLight(document.documentElement.dataset.theme==="light");update();const observer=new MutationObserver(update);observer.observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]});return()=>observer.disconnect()},[]);
  useEffect(()=>{if(!host.current)return;const observer=new ResizeObserver(([entry])=>setSize({width:Math.max(260,entry.contentRect.width),height:Math.max(260,entry.contentRect.height)}));observer.observe(host.current);return()=>observer.disconnect()},[]);
  useEffect(()=>{const controls=globe.current?.controls();if(!controls)return;const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;controls.autoRotate=rotating&&!reduced;controls.autoRotateSpeed=.35;controls.enableDamping=true;controls.minDistance=130;controls.maxDistance=380},[rotating,supported]);
  useImperativeHandle(ref,()=>({zoomIn(){const p=globe.current?.pointOfView();if(p)globe.current?.pointOfView({...p,altitude:Math.max(.8,p.altitude-.25)},350)},zoomOut(){const p=globe.current?.pointOfView();if(p)globe.current?.pointOfView({...p,altitude:Math.min(4,p.altitude+.25)},350)},reset(){globe.current?.pointOfView({lat:18,lng:20,altitude:2.15},500)}}),[]);
  if(supported===false)return <div className="globeFallback" role="status"><b>WebGL unavailable</b><p>Use the accessible Table view.</p></div>;
  return <div ref={host} className="realGlobe" aria-label={`Interactive globe showing ${points.length} leads`}>
    {supported===null?<div className="globeLoading">Preparing globe…</div>:<Globe ref={globe} width={size.width} height={size.height} backgroundColor="rgba(0,0,0,0)" globeImageUrl="/globe/earth-blue-marble.jpg" bumpImageUrl="/globe/earth-topology.png" showGraticules showAtmosphere atmosphereColor={light?"#007c80":"#65d9ff"} atmosphereAltitude={.15} pointsData={points} pointLat="lat" pointLng="lng" pointColor={(item)=>(item as Lead).primaryType==="agency"?"#25f4ee":"#fe2c55"} pointAltitude={(item)=>(item as Lead).id===selectedId?.04:.025} pointRadius={(item)=>(item as Lead).id===selectedId?.7:(item as Lead).primaryType==="agency"?.42:.52} pointResolution={12} pointLabel={(item)=>{const p=item as Lead;return `${p.displayName} · ${p.primaryType} · ${p.confidence} confidence`}} onPointClick={(item)=>{const p=item as Lead;onSelect(p);globe.current?.pointOfView({lat:p.lat,lng:p.lng,altitude:1.6},700)}} htmlElementsData={points} htmlLat="lat" htmlLng="lng" htmlAltitude={.04} htmlElement={(item)=>{const p=item as Lead;const marker=document.createElement("button");marker.className=`webglMarker ${p.primaryType}${p.id===selectedId?" selected":""}`;marker.type="button";marker.title=`${p.displayName}, ${p.primaryType}, ${p.confidence} confidence`;marker.setAttribute("aria-label",marker.title);marker.textContent=p.primaryType==="agency"?"A":"B";marker.onclick=()=>{onSelect(p);globe.current?.pointOfView({lat:p.lat,lng:p.lng,altitude:1.6},700)};return marker}} onGlobeReady={()=>{globe.current?.pointOfView({lat:18,lng:20,altitude:2.15},0);const controls=globe.current?.controls();if(controls){controls.autoRotate=rotating&&!matchMedia("(prefers-reduced-motion: reduce)").matches;controls.autoRotateSpeed=.35}}}/>}
  </div>;
});
